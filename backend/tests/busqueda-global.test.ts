import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
import type {Pool} from 'pg';
import {tokensBusqueda,tiposPermitidos,type ActorBusqueda} from '../src/modules/busqueda/busqueda.domain.js';
import {buscarCategoria} from '../src/modules/busqueda/busqueda.repository.js';
import {crearServicioBusqueda} from '../src/modules/busqueda/busqueda.service.js';
import {consultarFamiliaPorId} from '../src/modules/familias/familias.repository.js';

const permisos=['familias.ver','comunidades.ver','proyectos.ver','usuarios.gestionar','proyectos.gestionar','evidencias.gestionar','pagos.ver','pagos.gestionar'];
const actor:ActorBusqueda={organizacionId:'org',sub:'usuario',roles:['ADMINISTRADOR'],permisos};
test('Búsqueda global: normalización, límites y valores no válidos',()=>{
 assert.deepEqual(tokensBusqueda('  HERNÁNDEZ María '),['hernandez','maria']);
 for(const q of [undefined,[],{},'a','%','x'.repeat(81),'a b c d e f g h i'])assert.equal(tokensBusqueda(q),null);
 assert.deepEqual(tokensBusqueda('FAM-40'),['fam-40']);
});
test('Búsqueda global: no consulta categorías sin autorización',async()=>{
 assert.deepEqual(tiposPermitidos(actor),['familias','comunidades','proyectos','donantes','pagos']);
 assert.deepEqual(tiposPermitidos({...actor,roles:['CAMPO']}),['familias','comunidades','proyectos','pagos']);
 const llamadas:unknown[][]=[];
 const buscar=crearServicioBusqueda(async(...args)=>{llamadas.push(args);return [];});
 for(const rol of ['DONANTE','CONSULTA','SUPERADMINISTRADOR'])assert.deepEqual(await buscar({...actor,roles:[rol]},['ana']),[]);
 await buscar({...actor,permisos:[]},['ana']);assert.equal(llamadas.length,0);
 await buscar({...actor,roles:['CAMPO'],permisos:['pagos.ver']},['ana']);
 assert.deepEqual(llamadas,[['pagos','org',['ana'],'usuario']]);
});
test('Búsqueda global: SQL real, aislamiento, datos mínimos, límite y expediente exacto',async()=>{
 const db=new PGlite();
 try{
  const sql=(n:string)=>readFileSync(new URL('../../database/sql/'+n+'.sql',import.meta.url),'utf8').replaceAll('CREATE EXTENSION IF NOT EXISTS pgcrypto;','');
  for(const n of ['001_esquema_inicial','002_configurar_roles_permisos','003_multi_organizacion_base','004_aislamiento_territorial','013_donantes_y_brigadas','016_estado_donantes_y_brigadas','030_proveedores_multitenant','032_flujo_autorizacion_pagos','046_identificacion_familiar'])await db.exec(sql(n));
  const id=async(s:string,p:unknown[]=[]) => (await db.query<{id:string}>(s,p)).rows[0].id;
  const org=await id("SELECT id FROM organizaciones WHERE slug='ministerio-sal-y-luz'");
  const otra=await id("INSERT INTO organizaciones(nombre,slug) VALUES('Otra','otra-busqueda') RETURNING id");
  const semillas=async(o:string,sufijo:string)=>{
   const comunidad=await id("INSERT INTO comunidades(nombre,municipio,departamento,organizacion_id) VALUES($2,'M','Cortés',$1) RETURNING id",[o,'María '+sufijo]);
   const proyecto=await id("INSERT INTO proyectos(comunidad_id,nombre,tipo,fecha_inicio) VALUES($1,'María proyecto','VIVIENDA',CURRENT_DATE) RETURNING id",[comunidad]);
   const familia=await id("INSERT INTO familias(comunidad_id,nombre_referencia) VALUES($1,'Hogar') RETURNING id",[comunidad]);
   const persona=await id("INSERT INTO personas(primer_nombre,primer_apellido) VALUES('María','Hernández') RETURNING id");
   await db.query("INSERT INTO miembros_familia(familia_id,persona_id,referente_tipo) VALUES($1,$2,'MADRE')",[familia,persona]);
   const donante=await id("INSERT INTO donantes(organizacion_id,nombre,correo) VALUES($1,'María donante','privado@test') RETURNING id",[o]);
   const proveedor=await id("INSERT INTO proveedores(organizacion_id,nombre_comercial) VALUES($1,'María proveedor') RETURNING id",[o]);
   const usuario=await id("INSERT INTO usuarios(email,hash_contrasena,organizacion_id) VALUES($1,'hash',$2) RETURNING id",['prueba'+sufijo+'@test',o]);
   const pago=await id("INSERT INTO solicitudes_pago(proyecto_id,proveedor_id,concepto,valor_solicitado,solicitado_por_usuario_id) VALUES($1,$2,'María pago',100,$3) RETURNING id",[proyecto,proveedor,usuario]);
   return {comunidad,proyecto,familia,donante,proveedor,usuario,pago};
  };
  const a=await semillas(org,'propia'),b=await semillas(otra,'ajena');
  const otro=await id("INSERT INTO usuarios(email,hash_contrasena,organizacion_id) VALUES('otro@test','hash',$1) RETURNING id",[org]);
  const pagoOtro=await id("INSERT INTO solicitudes_pago(proyecto_id,proveedor_id,concepto,valor_solicitado,solicitado_por_usuario_id) VALUES($1,$2,'María pago segundo',200,$3) RETURNING id",[a.proyecto,a.proveedor,otro]);
  const pool={query:(sql:string,args:unknown[])=>db.query(sql,args)} as unknown as Pool;
  const buscar=crearServicioBusqueda((...args)=>buscarCategoria(pool,...args));
  const administrador={...actor,organizacionId:org,sub:a.usuario};
  const resultados=await buscar(administrador,['maria']);
  assert.deepEqual(new Set(resultados.map(r=>r.id)),new Set([a.comunidad,a.proyecto,a.familia,a.donante,a.pago,pagoOtro]));
  assert.ok(resultados.every(r=>Object.keys(r).every(k=>['id','titulo','detalle','codigo','tipo'].includes(k))));
  assert.ok(resultados.every(r=>!Object.values(b).includes(r.id)));
  const campo=await buscar({...administrador,roles:['CAMPO']},['maria']);
  assert.deepEqual(campo.filter(r=>r.tipo==='pagos').map(r=>r.id),[a.pago]);
  assert.ok(!campo.some(r=>r.tipo==='donantes'));
  const exacto=await consultarFamiliaPorId(pool,a.familia,org);
  assert.equal(exacto.rows[0].nombreReferencia,'María Hernández');
  assert.equal(exacto.rows[0].integrantesRegistrados,1);
  assert.match(exacto.rows[0].codigo,/^FAM-\d+$/);
  assert.equal((await consultarFamiliaPorId(pool,b.familia,org)).rows.length,0);
  await db.query("INSERT INTO familias(comunidad_id,nombre_referencia) SELECT $1,'María '||n FROM generate_series(1,30) n",[a.comunidad]);
  assert.equal((await buscar(administrador,['maria'])).filter(r=>r.tipo==='familias').length,5);
  assert.deepEqual(await buscar(administrador,["' OR 1=1 --"]),[]);
 }finally{await db.close();}
});

test('Búsqueda global HTTP: exige sesión, valida q y usa únicamente tenant autenticado',async()=>{
 const {default:express}=await import('express');
 const {crearRouterBusqueda}=await import('../src/modules/busqueda/busqueda.routes.js');
 const {crearControladorBusqueda}=await import('../src/modules/busqueda/busqueda.controller.js');
 const llamadas:unknown[][]=[];
 const app=express();
 const controlador=crearControladorBusqueda(crearServicioBusqueda(async(...args)=>{llamadas.push(args);return [];}));
 app.use('/api/busqueda',crearRouterBusqueda(undefined,controlador));
 app.use('/prueba',crearRouterBusqueda((req,res,next)=>{
  req.auth={...actor,roles:['CAMPO'],permisos:['pagos.ver']} as typeof req.auth;next();
 },controlador));
 const server=app.listen(0,'127.0.0.1');
 try{
  await new Promise<void>(r=>server.once('listening',r));
  const addr=server.address();assert.ok(addr&&typeof addr!=='string');
  const root='http://127.0.0.1:'+addr.port;
  assert.equal((await fetch(root+'/api/busqueda?q=ana')).status,401);
  const invalida=await fetch(root+'/prueba?q=a');assert.equal(invalida.status,400);
  assert.equal(invalida.headers.get('cache-control'),'no-store');
  assert.equal(llamadas.length,0);
  const r=await fetch(root+'/prueba?q=Ana&organizacionId=ajena&autor=otro');
  assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'no-store');
  assert.deepEqual(await r.json(),{resultados:[]});
  assert.deepEqual(llamadas,[['pagos','org',['ana'],'usuario']]);
 }finally{await new Promise<void>((resolve,reject)=>server.close(error=>error?reject(error):resolve()));}
});
