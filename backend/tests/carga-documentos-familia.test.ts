import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
import express,{type RequestHandler} from 'express';
import {createServer} from 'node:http';
import type {AddressInfo} from 'node:net';
import type {Pool} from 'pg';
import {validarArchivoFamilia} from '../src/modules/familias/documentos-familia.domain.js';
import {crearDependenciasDocumentosFamilia} from '../src/modules/familias/documentos-familia.composition.js';
import {crearServicioDocumentosFamilia} from '../src/modules/familias/documentos-familia.service.js';
import {crearControladoresDocumentosFamilia} from '../src/modules/familias/documentos-familia.controller.js';
import {crearRouterDocumentosFamilia} from '../src/modules/familias/documentos-familia.routes.js';
const pdf=Buffer.from('%PDF-1.7\nprueba');const jpg=Buffer.from([255,216,255,217]);
test('Carga familiar: categorías y firmas binarias, máximo 10 MB',()=>{
 assert.ok(validarArchivoFamilia('TENENCIA_TERRENO','application/pdf',pdf));assert.ok(validarArchivoFamilia('FOTO_FAMILIA','image/jpeg',jpg));
 assert.ok(validarArchivoFamilia('FOTO_VIVIENDA_ACTUAL','image/png',Buffer.from([137,80,78,71,13,10,26,10])));
 assert.ok(!validarArchivoFamilia('TENENCIA_TERRENO','image/jpeg',jpg));assert.ok(!validarArchivoFamilia('FOTO_FAMILIA','application/pdf',pdf));
 assert.ok(!validarArchivoFamilia('FOTO_FAMILIA','image/jpeg',pdf));assert.ok(!validarArchivoFamilia('OTRO','application/pdf',Buffer.alloc(10*1024*1024+1)));
 assert.ok(!validarArchivoFamilia('OTRO','application/pdf',Buffer.alloc(0)));
});
test('Expediente privado: migración, carga HTTP, auditoría, aislamiento, consulta y revisión',async()=>{
 const db=new PGlite(),server=createServer();const objetos=new Map<string,Buffer>();let fallaEliminacion=false;
 try{
  for(const n of ['001_esquema_inicial','002_configurar_roles_permisos','003_multi_organizacion_base','004_aislamiento_territorial','026_expediente_familias_vivienda','046_identificacion_familiar','047_evidencias_expediente_familiar','047_evidencias_expediente_familiar'])await db.exec(readFileSync(new URL('../../database/sql/'+n+'.sql',import.meta.url),'utf8').replaceAll('CREATE EXTENSION IF NOT EXISTS pgcrypto;',''));
  const id=async(s:string,p:unknown[]=[])=> (await db.query<{id:string}>(s,p)).rows[0].id;
  const org=await id("SELECT id FROM organizaciones WHERE slug='ministerio-sal-y-luz'");const otro=await id("INSERT INTO organizaciones(nombre,slug) VALUES('Otra','otra-docs') RETURNING id");
  const c=await id("INSERT INTO comunidades(nombre,municipio,departamento,organizacion_id) VALUES('Comunidad','M','Cortés',$1) RETURNING id",[org]);
  const familia=await id('INSERT INTO familias(comunidad_id) VALUES($1) RETURNING id',[c]);
  const usuario=await id("INSERT INTO usuarios(email,hash_contrasena,organizacion_id) VALUES('doc@prueba.test','hash',$1) RETURNING id",[org]);
  const revisor=await id("INSERT INTO usuarios(email,hash_contrasena,organizacion_id) VALUES('rev@prueba.test','hash',$1) RETURNING id",[org]);
  const query=async(sql:string,args?:unknown[])=>{const r=await db.query(sql,args);return {...r,rowCount:r.rows.length||r.affectedRows||0};};
  const pool={query,connect:async()=>({query,release:()=>{}})} as unknown as Pool;
  const deps=crearDependenciasDocumentosFamilia(pool,{disponible:()=>true,firmar:async clave=>{assert.ok(objetos.has(clave));return 'https://privado.example/temporal';},cargar:async(clave,_mime,datos)=>{objetos.set(clave,datos);},eliminar:async clave=>{if(fallaEliminacion)throw Error('fallo de R2');objetos.delete(clave);}});
  const auth:RequestHandler=(req,_res,next)=>{const rol=req.get('x-rol')??'ADMINISTRADOR';req.auth={sub:req.get('x-revisor')?revisor:usuario,organizacionId:req.get('x-otro')?otro:org,roles:[rol],permisos:['comunidades.ver','comunidades.gestionar']} as NonNullable<typeof req.auth>;next();};
  const app=express();app.use(express.json({limit:'1mb'}));app.use('/familias',crearRouterDocumentosFamilia(auth,crearControladoresDocumentosFamilia(crearServicioDocumentosFamilia(deps))));server.on('request',app);
  await new Promise<void>(resolve=>server.listen(0,'127.0.0.1',resolve));const base=`http://127.0.0.1:${(server.address() as AddressInfo).port}/familias/${familia}/documentos`;
  const subir=(tipo:string,mime:string,datos:Buffer,h:Record<string,string>={})=>fetch(`${base}?tipo=${tipo}`,{method:'POST',body:new Uint8Array(datos),headers:{'Content-Type':mime,...h}});
  assert.equal((await subir('TENENCIA_TERRENO','application/pdf',pdf,{'x-rol':'CAMPO'})).status,403);
  assert.equal((await subir('TENENCIA_TERRENO','application/pdf',pdf,{'x-rol':'DONANTE'})).status,403);
  assert.equal((await subir('TENENCIA_TERRENO','application/pdf',pdf,{'x-otro':'1'})).status,404);assert.equal(objetos.size,0);
  assert.equal((await subir('FOTO_FAMILIA','application/pdf',pdf)).status,400);
  const r=await subir('TENENCIA_TERRENO','application/pdf',pdf);assert.equal(r.status,201,await r.clone().text());const doc=(await r.json()).id;
  for(const tipo of ['FOTO_FAMILIA','FOTO_VIVIENDA_ACTUAL']){const f=await subir(tipo,'image/jpeg',jpg);assert.equal(f.status,201,await f.clone().text());}
  assert.equal(objetos.size,3);assert.equal((await db.query("SELECT id FROM bitacora_auditoria WHERE accion='CARGAR_DOCUMENTO_FAMILIAR'")).rows.length,3);
  const lista=await (await fetch(base,{headers:{'x-rol':'CAMPO'}})).json();assert.equal(lista.documentos.length,3);assert.equal(lista.documentos[0].clave,undefined);
  assert.equal((await fetch(base,{headers:{'x-rol':'DONANTE'}})).status,403);
  assert.equal((await fetch(`${base}/${doc}/descarga`,{headers:{'x-otro':'1'}})).status,404);
  assert.equal((await fetch(`${base}/${doc}/descarga`)).status,200);
  const revisar=(headers:Record<string,string>)=>fetch(`${base}/${doc}/revisar`,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify({estado:'APROBADO'})});
  assert.equal((await revisar({})).status,409);assert.equal((await revisar({'x-revisor':'1'})).status,200);
  // Simular error de persistencia tras subir: compensación elimina el objeto huérfano.
  const servicio=crearServicioDocumentosFamilia({...deps,registrarConAuditoria:async()=>{throw Error('fallo simulado');}});
  await assert.rejects(servicio.cargarDocumento(familia,org,usuario,'FOTO_FAMILIA','image/jpeg',jpg),/fallo simulado/);assert.equal(objetos.size,3);
  const quitar=(id:string,headers:Record<string,string>={})=>fetch(base+'/'+id,{method:'DELETE',headers});
  assert.equal((await quitar(doc,{'x-rol':'CAMPO'})).status,403);
  assert.equal((await quitar(doc,{'x-rol':'DONANTE'})).status,403);
  assert.equal((await quitar(doc,{'x-otro':'1'})).status,404);
  assert.equal(objetos.size,3);
  const retiro=await quitar(doc);assert.equal(retiro.status,200,await retiro.clone().text());assert.equal((await retiro.json()).limpiezaPendiente,false);
  assert.equal(objetos.size,2);
  assert.equal((await fetch(base+'/'+doc+'/descarga')).status,404);
  assert.equal((await quitar(doc)).status,404);
  const restantes=(await (await fetch(base)).json()).documentos;assert.equal(restantes.length,2);assert.ok(!restantes.some((d:{id:string})=>d.id===doc));
  assert.equal((await db.query("SELECT id FROM bitacora_auditoria WHERE accion='RETIRAR_DOCUMENTO_FAMILIAR' AND entidad_id=$1",[doc])).rows.length,1);
  // Retirar también una foto pendiente; si R2 falla no debe reaparecer en el expediente.
  fallaEliminacion=true;const otroRetiro=await quitar(restantes[0].id,{'x-rol':'COORDINADOR'});
  assert.equal(otroRetiro.status,200);assert.equal((await otroRetiro.json()).limpiezaPendiente,true);
  assert.equal((await fetch(base+'/'+restantes[0].id+'/descarga')).status,404);
  assert.equal((await (await fetch(base)).json()).documentos.length,1);
 }finally{if(server.listening)await new Promise<void>(resolve=>server.close(()=>resolve()));await db.close();}
});
