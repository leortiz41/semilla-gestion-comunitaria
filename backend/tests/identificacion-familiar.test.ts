import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
import type {Pool} from 'pg';
import {camposFamilia,datosReferente,filtrosFamilia} from '../src/modules/familias/familias.domain.js';
import {buscarFamilias,registrarFamiliaConReferente,asignarReferenteFamilia} from '../src/modules/familias/identificacion-familia.repository.js';

test('Identificación familiar: valida nombres, rol y filtros sin confiar en tenant enviado',()=>{
 assert.equal(datosReferente({primerNombre:' ',primerApellido:'López',tipo:'MADRE'}),null);
 assert.equal(datosReferente({primerNombre:'Ana',primerApellido:'López',tipo:'INVALIDO'}),null);
 assert.equal(filtrosFamilia({pagina:'0'}),null);assert.equal(filtrosFamilia({campo:'otro'}),null);
 assert.deepEqual(filtrosFamilia({q:' HERNÁNDEZ   María ',organizacionId:'otra'})?.tokens,['hernandez','maria']);
});

test('Identificación familiar: migración, registro atómico, búsqueda paginada y aislamiento real',async()=>{
 const db=new PGlite();
 try{
  const sql=(nombre:string)=>readFileSync(new URL('../../database/sql/'+nombre+'.sql',import.meta.url),'utf8').replaceAll('CREATE EXTENSION IF NOT EXISTS pgcrypto;','');
  for(const n of ['001_esquema_inicial','002_configurar_roles_permisos','003_multi_organizacion_base','004_aislamiento_territorial'])await db.exec(sql(n));
  const id=async(s:string,p:unknown[]=[])=> (await db.query<{id:string}>(s,p)).rows[0].id;
  const org=await id("SELECT id FROM organizaciones WHERE slug='ministerio-sal-y-luz'");
  const otro=await id("INSERT INTO organizaciones(nombre,slug) VALUES('Otra','otra-identificacion') RETURNING id");
  const comunidad=await id("INSERT INTO comunidades(nombre,municipio,departamento,organizacion_id) VALUES('Agua Amarilla','M','Cortés',$1) RETURNING id",[org]);
  const externa=await id("INSERT INTO comunidades(nombre,municipio,departamento,organizacion_id) VALUES('Externa','M','Cortés',$1) RETURNING id",[otro]);
  const legacy=await id("INSERT INTO familias(comunidad_id,nombre_referencia) VALUES($1,'Familia antigua') RETURNING id",[comunidad]);
  await db.exec(sql('046_identificacion_familiar'));await db.exec(sql('046_identificacion_familiar'));
  const query=async(sql:string,args?:unknown[])=>{const r=await db.query(sql,args);return {...r,rowCount:r.rows.length||r.affectedRows||0};};
  const pool={query,connect:async()=>({query,release:()=>{}})} as unknown as Pool;
  const d=datosReferente({primerNombre:'María',segundoNombre:'Elena',primerApellido:'Hernández',segundoApellido:'López',tipo:'MADRE'})!;
  const formulario=camposFamilia({comunidadId:comunidad});
  const f=await registrarFamiliaConReferente(pool,formulario,d,org);assert.ok(f?.id);
  const f2=await registrarFamiliaConReferente(pool,formulario,{...d,primerNombre:'Rosa'},org);assert.ok(f2?.id);
  assert.equal(await registrarFamiliaConReferente(pool,camposFamilia({comunidadId:externa}),d,org),null);
  await registrarFamiliaConReferente(pool,camposFamilia({comunidadId:externa}),d,otro);
  const r=await buscarFamilias(pool,org,filtrosFamilia({q:'Lopez maria hernandez',campo:'referente'})!);
  assert.equal(r.total,1);assert.equal(r.familias[0].id,f.id);assert.equal(r.familias[0].integrantesRegistrados,1);assert.equal(r.familias[0].referenteTipo,'MADRE');
  assert.match(r.familias[0].codigo,/^FAM-\d+$/);
  assert.equal((await buscarFamilias(pool,org,filtrosFamilia({q:'hernandez',campo:'apellido'})!)).total,2);
  assert.equal((await buscarFamilias(pool,org,filtrosFamilia({q:'familia antigua'})!)).familias[0].id,legacy);
  const miembro=await id('SELECT id FROM miembros_familia WHERE familia_id=$1',[f.id]);
  const actor=await id("INSERT INTO usuarios(email,hash_contrasena,organizacion_id) VALUES('prueba@familia.test','hash',$1) RETURNING id",[org]);
  assert.equal(await asignarReferenteFamilia(pool,f2.id,miembro,'PADRE',org,actor),false);
  assert.equal(await asignarReferenteFamilia(pool,f.id,miembro,'PADRE',otro,actor),false);
  assert.equal(await asignarReferenteFamilia(pool,f.id,miembro,'MADRE',org,actor),true);
  await db.query('UPDATE miembros_familia SET fecha_salida=CURRENT_DATE WHERE id=$1',[miembro]);
  assert.equal((await buscarFamilias(pool,org,filtrosFamilia({q:'maria',campo:'referente'})!)).total,0);
  assert.equal(await asignarReferenteFamilia(pool,f.id,miembro,'MADRE',org,actor),false);
  await db.query("INSERT INTO familias(comunidad_id,nombre_referencia) SELECT $1,'Hogar numerado '||n FROM generate_series(1,510) n",[comunidad]);
  const pag=await buscarFamilias(pool,org,filtrosFamilia({q:'hogar numerado',pagina:'22'})!);
  assert.equal(pag.total,510);assert.equal(pag.familias.length,6);
  assert.equal((await buscarFamilias(pool,org,filtrosFamilia({q:'%',campo:'todos'})!)).total,0);
 }finally{await db.close();}
});
