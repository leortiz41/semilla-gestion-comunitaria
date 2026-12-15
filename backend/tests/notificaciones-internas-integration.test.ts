import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import type {Pool} from 'pg';
import {registrarRevisionPago,bandejaInterna,marcarInterna} from '../src/modules/notificaciones/internas.repository.js';

test('notificaciones internas: SQL parametrizado real, duplicados, lectura y aislamiento',async()=>{
 const db=new PGlite();
 try{
  await db.exec('CREATE TABLE usuarios(id UUID PRIMARY KEY, organizacion_id UUID NOT NULL, activo BOOLEAN NOT NULL DEFAULT TRUE, UNIQUE(id,organizacion_id))');
  await db.exec(await readFile(new URL('../../database/sql/044_notificaciones_internas.sql',import.meta.url),'utf8'));
  const org='00000000-0000-4000-8000-000000000001',otraOrg='00000000-0000-4000-8000-000000000002';
  const usuario='00000000-0000-4000-8000-000000000003',otro='00000000-0000-4000-8000-000000000004';
  const solicitud='00000000-0000-4000-8000-000000000005';
  await db.query('INSERT INTO usuarios(id,organizacion_id) VALUES($1,$2),($3,$4)',[usuario,org,otro,otraOrg]);
  const pool={query:async(sql:string,args?:unknown[])=>{const r=await db.query(sql,args);return {...r,rowCount:r.affectedRows??r.rows.length};}} as unknown as Pool;
  assert.equal(await registrarRevisionPago(pool,org,usuario,solicitud,'APROBADA'),1);
  assert.equal(await registrarRevisionPago(pool,org,usuario,solicitud,'APROBADA'),0);
  assert.equal(await registrarRevisionPago(pool,otraOrg,usuario,solicitud,'APROBADA'),0);
  const bandeja=await bandejaInterna(pool,org,usuario);
  assert.equal(bandeja.noLeidas,1);
  assert.equal(bandeja.notificaciones.length,1);
  assert.equal(bandeja.notificaciones[0].tipo,'PAGO_APROBADO');
  assert.equal((await bandejaInterna(pool,otraOrg,otro)).noLeidas,0);
  assert.equal(await marcarInterna(pool,otraOrg,otro,bandeja.notificaciones[0].id),0);
  assert.equal(await marcarInterna(pool,org,usuario,bandeja.notificaciones[0].id),1);
  assert.equal((await bandejaInterna(pool,org,usuario)).noLeidas,0);
  await db.exec('BEGIN');
  assert.equal(await registrarRevisionPago(pool,org,usuario,solicitud,'RECHAZADA'),1);
  await db.exec('ROLLBACK');
  assert.equal((await bandejaInterna(pool,org,usuario)).notificaciones.length,1);
  assert.equal(await registrarRevisionPago(pool,org,usuario,solicitud,'RECHAZADA'),1);
  assert.equal(await marcarInterna(pool,org,usuario,null),1);
  assert.equal((await bandejaInterna(pool,org,usuario)).noLeidas,0);
 }finally{await db.close();}
});
