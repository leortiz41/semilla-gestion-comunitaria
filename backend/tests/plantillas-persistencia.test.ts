import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import type {Pool} from 'pg';
import * as repo from '../src/modules/configuracion/plantillas.repository.js';
import {crearServicioPlantillas} from '../src/modules/configuracion/plantillas.service.js';
import {catalogoPlantillas} from '../src/modules/configuracion/plantillas.domain.js';
test('plantillas: versiones, conflictos, autor y aislamiento SQL real',async()=>{
 const db=new PGlite();
 try{
  await db.exec('CREATE TABLE organizaciones(id UUID PRIMARY KEY,activo BOOLEAN DEFAULT TRUE); CREATE TABLE usuarios(id UUID PRIMARY KEY,organizacion_id UUID NOT NULL,activo BOOLEAN DEFAULT TRUE,UNIQUE(id,organizacion_id))');
  const sql=await readFile(new URL('../../database/sql/045_plantillas_documentales.sql',import.meta.url),'utf8');
  await db.exec(sql);await db.exec(sql);
  const org='00000000-0000-4000-8000-000000000001',otra='00000000-0000-4000-8000-000000000002',autor='00000000-0000-4000-8000-000000000003',externo='00000000-0000-4000-8000-000000000004';
  await db.query('INSERT INTO organizaciones(id) VALUES($1),($2)',[org,otra]);
  await db.query('INSERT INTO usuarios(id,organizacion_id) VALUES($1,$2),($3,$4)',[autor,org,externo,otra]);
  const pool={query:(sql:string,args?:unknown[])=>db.query(sql,args)} as unknown as Pool;
  const s=crearServicioPlantillas({listar:(...a)=>repo.listarPlantillas(pool,...a),historial:(...a)=>repo.historialPlantilla(pool,...a),publicar:(...a)=>repo.publicarPlantilla(pool,...a)});
  const tipo='orden_desembolso';
  const configuracion={titulo:'Orden original',campos:catalogoPlantillas[tipo].obligatorios,firmas:[],pie:'',color:'#286b48',mostrarLogo:true,mostrarLema:false};
  assert.equal((await s.listar(org)).plantillas.length,0);
  assert.equal((await s.publicar(org,autor,tipo,{versionEsperada:0,configuracion})).version,1);
  await assert.rejects(s.publicar(org,autor,tipo,{versionEsperada:0,configuracion}),{status:409});
  await assert.rejects(s.publicar(org,externo,tipo,{versionEsperada:1,configuracion}),{status:409});
  await assert.rejects(s.publicar(org,autor,tipo,{versionEsperada:1,configuracion:{...configuracion,campos:[]}}),{status:400});
  assert.equal((await s.publicar(org,autor,tipo,{versionEsperada:1,configuracion:{...configuracion,titulo:'Orden nueva'}})).version,2);
  assert.equal((await s.listar(org)).plantillas[0].configuracion.titulo,'Orden nueva');
  assert.equal((await s.listar(otra)).plantillas.length,0);
  const h=await s.historial(org,tipo,'2147483647');
  assert.deepEqual(h.versiones.map(v=>v.version),[2,1]);
  assert.equal(h.versiones[1].configuracion.titulo,'Orden original');
  assert.equal((await s.historial(otra,tipo,'2147483647')).versiones.length,0);
  await db.query('UPDATE organizaciones SET activo=false WHERE id=$1',[org]);
  await assert.rejects(s.publicar(org,autor,tipo,{versionEsperada:2,configuracion}),{status:409});
 }finally{await db.close();}
});
