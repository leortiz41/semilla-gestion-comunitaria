import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import type {Pool} from 'pg';
import {registrarNuevaSolicitudPago,registrarRevisionPago,bandejaInterna,marcarInterna,indicadoresInternos,historialInterno} from '../src/modules/notificaciones/internas.repository.js';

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
  assert.deepEqual(await indicadoresInternos(pool,org,usuario,7),{dias:7,total:1,leidas:1,pendientes:0,categorias:{proyectos:0,actividades:0,pagos:1,vencimientos:0,otros:0}});
  assert.equal((await indicadoresInternos(pool,otraOrg,usuario,90)).total,0);
  assert.equal((await indicadoresInternos(pool,org,otro,90)).total,0);
  await db.query("UPDATE notificaciones_internas SET creado_en=NOW()-INTERVAL '10 days' WHERE usuario_id=$1",[usuario]);
  assert.equal((await indicadoresInternos(pool,org,usuario,7)).total,0);
  assert.equal((await indicadoresInternos(pool,org,usuario,30)).total,1);
  const filtros={pagina:1,categoria:'pagos',estado:'leidas',dias:30,busqueda:'aprobada'};
  assert.equal((await historialInterno(pool,org,usuario,'ninguno',filtros)).notificaciones.length,1);
  assert.equal((await historialInterno(pool,otraOrg,usuario,'ninguno',filtros)).notificaciones.length,0);
  assert.equal((await historialInterno(pool,org,usuario,'ninguno',{...filtros,estado:'pendientes'})).notificaciones.length,0);
  assert.equal((await historialInterno(pool,org,usuario,'ninguno',{...filtros,pagina:2})).notificaciones.length,0);
  await db.exec('BEGIN');
  assert.equal(await registrarRevisionPago(pool,org,usuario,solicitud,'RECHAZADA'),1);
  await db.exec('ROLLBACK');
  assert.equal((await bandejaInterna(pool,org,usuario)).notificaciones.length,1);
  assert.equal(await registrarRevisionPago(pool,org,usuario,solicitud,'RECHAZADA'),1);
  assert.equal(await marcarInterna(pool,org,usuario,null),1);
  assert.equal((await bandejaInterna(pool,org,usuario)).noLeidas,0);
 }finally{await db.close();}
});

test('nueva solicitud: destinatarios con permisos efectivos, restricciones y aislamiento SQL real',async()=>{
 const db=new PGlite();
 try{
  for(const nombre of ['001_esquema_inicial','002_configurar_roles_permisos','003_multi_organizacion_base','004_aislamiento_territorial','034_restricciones_permisos_usuarios_tenant','035_permisos_roles_tenant','039_solicitudes_pago_por_roles','042_notificaciones_multicanal','044_notificaciones_internas']){
   await db.exec((await readFile(new URL('../../database/sql/'+nombre+'.sql',import.meta.url),'utf8')).replaceAll('CREATE EXTENSION IF NOT EXISTS pgcrypto;',''));
  }
  const org=(await db.query<{id:string}>("SELECT id FROM organizaciones WHERE slug='ministerio-sal-y-luz'")).rows[0].id;
  const otra=(await db.query<{id:string}>("INSERT INTO organizaciones(nombre,slug) VALUES('Otra','otra-notificaciones') RETURNING id")).rows[0].id;
  async function usuario(nombre:string,rol:string,tenant=org){
   const id=(await db.query<{id:string}>('INSERT INTO usuarios(email,hash_contrasena,organizacion_id) VALUES($1,$2,$3) RETURNING id',[nombre+'@semilla.test','hash-prueba',tenant])).rows[0].id;
   await db.query('INSERT INTO usuarios_roles(usuario_id,rol_id) SELECT $1,id FROM roles WHERE nombre=$2',[id,rol]);return id;
  }
  const autor=await usuario('autor','ADMINISTRADOR'),admin=await usuario('admin','ADMINISTRADOR'),coord=await usuario('coord','COORDINADOR'),campo=await usuario('campo','CAMPO'),externo=await usuario('externo','ADMINISTRADOR',otra),bloqueado=await usuario('bloqueado','ADMINISTRADOR'),inactivo=await usuario('inactivo','ADMINISTRADOR');
  await db.query('UPDATE usuarios SET activo=false WHERE id=$1',[inactivo]);
  assert.equal((await db.query("INSERT INTO usuarios_permisos_restringidos(organizacion_id,usuario_id,permiso_id,actualizado_por_usuario_id) SELECT $1,$2,id,$3 FROM permisos WHERE codigo='pagos.gestionar'",[org,bloqueado,admin])).affectedRows,1);
  const pool={query:async(sql:string,args?:unknown[])=>{const r=await db.query(sql,args);return {...r,rowCount:r.affectedRows??r.rows.length};}} as unknown as Pool;
  const solicitud='00000000-0000-4000-8000-000000000010';
  assert.equal(await registrarNuevaSolicitudPago(pool,org,autor,solicitud),2);
  assert.equal(await registrarNuevaSolicitudPago(pool,org,autor,solicitud),0);
  for(const id of [admin,coord])assert.equal((await bandejaInterna(pool,org,id)).noLeidas,1);
  for(const id of [autor,campo,bloqueado,inactivo])assert.equal((await bandejaInterna(pool,org,id)).noLeidas,0);
  assert.equal((await bandejaInterna(pool,otra,externo)).noLeidas,0);
  assert.equal((await db.query("INSERT INTO organizaciones_roles_permisos_restringidos(organizacion_id,rol_id,permiso_id,actualizado_por_usuario_id) SELECT $1,r.id,p.id,$2 FROM roles r CROSS JOIN permisos p WHERE r.nombre='COORDINADOR' AND p.codigo='pagos.ver'",[org,admin])).affectedRows,1);
  assert.equal(await registrarNuevaSolicitudPago(pool,org,autor,'00000000-0000-4000-8000-000000000011'),1);
  assert.equal((await bandejaInterna(pool,org,coord)).noLeidas,1);
  assert.equal((await bandejaInterna(pool,org,admin)).noLeidas,2);
 }finally{await db.close();}
});
