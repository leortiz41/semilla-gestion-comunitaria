import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createServer} from 'node:http';
import type {AddressInfo} from 'node:net';
import express from 'express';
import {PGlite} from '@electric-sql/pglite';
import type {Pool} from 'pg';
import {crearAutenticacion,requirePermission,requireRole} from '../src/middleware/auth.middleware.js';
import {createAccessToken} from '../src/security/token.js';
import {autorizarRevisionPago} from '../src/domain/autorizacion-pagos.js';

const migraciones=['001_esquema_inicial','002_configurar_roles_permisos',
 '003_multi_organizacion_base','004_aislamiento_territorial',
 '034_restricciones_permisos_usuarios_tenant','035_permisos_roles_tenant',
 '039_solicitudes_pago_por_roles'];

test('Regla de aprobación: CAMPO no aprueba; COORDINADOR revisa solo solicitud ajena; ADMINISTRADOR puede autorrevisar',()=>{
 const datos={estadoActual:'SOLICITADA',solicitanteId:'a',revisorId:'a'};
 assert.equal(autorizarRevisionPago({...datos,rolesVigentes:['COORDINADOR']}),'AUTOAPROBACION_RESTRINGIDA');
 assert.equal(autorizarRevisionPago({...datos,rolesVigentes:['ADMINISTRADOR']}),'PERMITIDA');
 assert.equal(autorizarRevisionPago({...datos,revisorId:'b',rolesVigentes:['COORDINADOR']}),'PERMITIDA');
 assert.equal(autorizarRevisionPago({...datos,estadoActual:'APROBADA',rolesVigentes:['ADMINISTRADOR']}),'ESTADO_INVALIDO');
 assert.equal(autorizarRevisionPago({...datos,solicitanteId:null,rolesVigentes:['ADMINISTRADOR']}),'SIN_AUTOR');
});

test('Permisos de pagos por rol: migración idempotente y middleware HTTP con roles vigentes',async()=>{
 const previo=process.env.JWT_SECRET;
 process.env.JWT_SECRET='semilla-tests-pagos-solicitar-rol-2026-clave-segura';
 const db=new PGlite();
 const servidor=createServer();
 try{
  for(const nombre of migraciones){
   const sql=readFileSync(new URL(`../../database/sql/${nombre}.sql`,import.meta.url),'utf8')
    .replaceAll('CREATE EXTENSION IF NOT EXISTS pgcrypto;','');
   await db.exec(sql);
  }
  // Comprobar idempotencia de la asignación de roles.
  await db.exec(readFileSync(new URL('../../database/sql/039_solicitudes_pago_por_roles.sql',import.meta.url),'utf8'));
  const org=(await db.query<{id:string}>("SELECT id FROM organizaciones WHERE slug='ministerio-sal-y-luz'")).rows[0].id;
  const orgB=(await db.query<{id:string}>("INSERT INTO organizaciones(nombre,slug) VALUES('Tenant B pagos','tenant-b-pagos-semana7') RETURNING id")).rows[0].id;
  const usuarios:Record<string,{id:string;email:string;org:string}>={};
  for(const [nombre,organizacionId] of [
   ['CAMPO',org],['COORDINADOR',org],['ADMINISTRADOR',org],['CAMPO_B',orgB],
  ] as const){
   const email=nombre.toLowerCase()+'@semilla.test';
   const usuario=(await db.query<{id:string}>(
    'INSERT INTO usuarios(email,hash_contrasena,organizacion_id) VALUES($1,$2,$3) RETURNING id',
    [email,'hash-de-prueba',organizacionId])).rows[0];
   const rol=nombre==='CAMPO_B'?'CAMPO':nombre;
   await db.query('INSERT INTO usuarios_roles(usuario_id,rol_id) SELECT $1,id FROM roles WHERE nombre=$2',[usuario.id,rol]);
   usuarios[nombre]={id:usuario.id,email,org:organizacionId};
  }
  const permisos=await db.query<{nombre:string;codigo:string}>(`
   SELECT r.nombre,p.codigo FROM roles r JOIN roles_permisos rp ON rp.rol_id=r.id
   JOIN permisos p ON p.id=rp.permiso_id WHERE r.nombre IN ('CAMPO','COORDINADOR','ADMINISTRADOR')
   AND p.codigo IN ('pagos.ver','pagos.gestionar') ORDER BY r.nombre,p.codigo`);
  assert.deepEqual(permisos.rows.filter(x=>x.nombre==='CAMPO').map(x=>x.codigo),['pagos.ver']);
  assert.deepEqual(permisos.rows.filter(x=>x.nombre==='COORDINADOR').map(x=>x.codigo),['pagos.gestionar','pagos.ver']);
  assert.deepEqual(permisos.rows.filter(x=>x.nombre==='ADMINISTRADOR').map(x=>x.codigo),['pagos.gestionar','pagos.ver']);

  const query=async(sql:string,args?:unknown[])=>{
   const res=await db.query(sql,args);
   return {...res,rowCount:res.rows.length||res.affectedRows||0};
  };
  const pool={query} as unknown as Pool;
  const app=express();
  app.use(crearAutenticacion(pool));
  app.post('/solicitar',
   requireRole('ADMINISTRADOR','COORDINADOR','CAMPO'),requirePermission('pagos.ver'),
   (_req,res)=>res.status(201).json({ok:true}));
  app.post('/aprobar',
   requireRole('ADMINISTRADOR','COORDINADOR'),requirePermission('pagos.gestionar'),
   (_req,res)=>res.json({ok:true}));
  servidor.on('request',app);
  await new Promise<void>((resolve,reject)=>{
   servidor.once('error',reject);servidor.listen(0,resolve);
  });
  const origin=`http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
  const token=(nombre:keyof typeof usuarios)=>{
   const u=usuarios[nombre];
   return createAccessToken({usuarioId:u.id,email:u.email,organizacionId:u.org,
    roles:['ADMINISTRADOR'],permisos:['pagos.gestionar','pagos.ver'],debeCambiarContrasena:false});
  };
  const enviar=(ruta:string,nombre:string)=>fetch(origin+ruta,{
   method:'POST',headers:{Authorization:'Bearer '+token(nombre)},
  });
  for(const nombre of ['CAMPO','COORDINADOR','ADMINISTRADOR','CAMPO_B']){
   assert.equal((await enviar('/solicitar',nombre)).status,201,nombre);
  }
  assert.equal((await enviar('/aprobar','CAMPO')).status,403);
  assert.equal((await enviar('/aprobar','CAMPO_B')).status,403);
  assert.equal((await enviar('/aprobar','COORDINADOR')).status,200);
  assert.equal((await enviar('/aprobar','ADMINISTRADOR')).status,200);
 }finally{
  await new Promise<void>(resolve=>servidor.close(()=>resolve()));
  await db.close();
  if(previo===undefined)delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET=previo;
 }
});

test('Rutas de Pagos: solicitud tiene guardia separada y aprobación exige gestionar',()=>{
 const puente=readFileSync(new URL('../src/routes/pagos-operaciones.routes.ts',import.meta.url),'utf8');
 assert.ok(puente.includes("export { pagosOperacionesRouter } from '../modules/pagos/pagos-operaciones.routes.js'"));
 const source=readFileSync(new URL('../src/modules/pagos/pagos-operaciones.routes.ts',import.meta.url),'utf8');
 assert.match(source,/post\('\/solicitudes\/:id\/abonos',\.\.\.gestionar,/);
 assert.match(source,/post\('\/abonos\/:id\/confirmar',\.\.\.gestionar,/);
 assert.match(source,/post\('\/solicitudes',\.\.\.solicitar,/);
 assert.match(source,/post\('\/solicitudes\/:id\/revisar',\.\.\.gestionar,/);
 assert.match(source,/const solicitar=\[requireRole\('ADMINISTRADOR','COORDINADOR','CAMPO'\),requirePermission\('pagos.ver'\)\]/);
 assert.match(source,/const gestionar=\[requireRole\('ADMINISTRADOR','COORDINADOR'\),requirePermission\('pagos.gestionar'\)\]/);
});
