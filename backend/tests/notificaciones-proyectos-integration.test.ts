import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import type {Pool} from 'pg';
import {guardarPlanificacionActividad} from '../src/modules/proyectos/planificacion-actividad.service.js';
import type {DatosPlanificacionActividad} from '../src/modules/proyectos/planificacion-actividad.domain.js';
import {finalizarProyecto,reabrirProyecto} from '../src/modules/proyectos/cierre-proyecto.repository.js';
import {bandejaInterna,registrarEventoProyecto,registrarVencimientosActividades} from '../src/modules/notificaciones/internas.repository.js';

test('Proyectos: asignaciones, vencimientos y cierre con aislamiento, idempotencia y rollback SQL real',async()=>{
 const db=new PGlite();
 try{
  for(const nombre of ['001_esquema_inicial','002_configurar_roles_permisos','003_multi_organizacion_base','004_aislamiento_territorial','018_actividades_sin_equipo_misionero','019_avances_por_actividad','020_planificacion_ejecucion_resultados','021_autorrevision_avances','034_restricciones_permisos_usuarios_tenant','035_permisos_roles_tenant','042_notificaciones_multicanal','044_notificaciones_internas']){
   await db.exec((await readFile(new URL('../../database/sql/'+nombre+'.sql',import.meta.url),'utf8')).replaceAll('CREATE EXTENSION IF NOT EXISTS pgcrypto;',''));
  }
  const org=(await db.query<{id:string}>("SELECT id FROM organizaciones WHERE slug='ministerio-sal-y-luz'")).rows[0].id;
  const otra=(await db.query<{id:string}>("INSERT INTO organizaciones(nombre,slug) VALUES('Otra','otra-proyecto-notif') RETURNING id")).rows[0].id;
  async function usuario(nombre:string,rol:string,tenant=org){
   const id=(await db.query<{id:string}>('INSERT INTO usuarios(email,hash_contrasena,organizacion_id) VALUES($1,$2,$3) RETURNING id',[nombre+'@semilla.test','hash',tenant])).rows[0].id;
   await db.query('INSERT INTO usuarios_roles(usuario_id,rol_id) SELECT $1,id FROM roles WHERE nombre=$2',[id,rol]);
   return id;
  }
  const admin=await usuario('admin','ADMINISTRADOR'),campo=await usuario('campo','CAMPO'),otroCampo=await usuario('campo2','CAMPO'),externo=await usuario('externo','CAMPO',otra);
  const comunidad=(await db.query<{id:string}>("INSERT INTO comunidades(nombre,municipio,departamento,organizacion_id) VALUES('Comunidad','Municipio','Cortés',$1) RETURNING id",[org])).rows[0].id;
  const proyecto=(await db.query<{id:string}>("INSERT INTO proyectos(comunidad_id,nombre,tipo,fecha_inicio) VALUES($1,'Proyecto','EDUCACION_FORMAL','2026-12-01') RETURNING id",[comunidad])).rows[0].id;
  const query=async(sql:string,args?:unknown[])=>{const r=await db.query(sql,args);return {...r,rowCount:r.rows.length||r.affectedRows||0};};
  const pool={query,connect:async()=>({query,release(){}})} as unknown as Pool;
  const datos:DatosPlanificacionActividad={nombre:'Visitas',descripcion:null,estado:'PLANIFICADA',fechaInicio:'2026-12-01',fechaFin:'2026-12-20',responsableAsignadoId:campo,metaCantidad:null,unidadMedida:null,presupuestoEstimado:null,pesoResultado:null};
  async function guardar(id:string|null,responsable:string){
   await db.exec('BEGIN');
   try{const r=await guardarPlanificacionActividad(pool,proyecto,id,org,{...datos,responsableAsignadoId:responsable},admin,registrarEventoProyecto);await db.exec('COMMIT');return r;}
   catch(error){await db.exec('ROLLBACK');throw error;}
  }
  const creado=await guardar(null,campo);
  assert.equal(creado.tipo,'OK');
  if(creado.tipo!=='OK')throw new Error('Actividad no creada');
  const actividad=String(creado.actividad.id);
  const asignacion=await bandejaInterna(pool,org,campo);
  const destino={proyectoId:proyecto,proyecto:'Proyecto',comunidad:'Comunidad',actividadId:actividad,actividad:'Visitas'};
  assert.equal(asignacion.noLeidas,1);
  assert.equal(asignacion.notificaciones[0].referenciaId,actividad);
  assert.deepEqual(asignacion.notificaciones[0].destinoProyecto,destino);
  // Incluso una referencia inválida en el historial no debe revelar nombres de otra organización.
  await db.exec('BEGIN');
  await db.query(`INSERT INTO notificaciones_internas(organizacion_id,usuario_id,tipo,titulo,mensaje,referencia_id,clave_idempotencia)
    VALUES($1,$2,'PROYECTO_FINALIZADO','Aviso','Prueba',$3,'aislamiento')`,[otra,externo,proyecto]);
  assert.equal((await bandejaInterna(pool,otra,externo)).notificaciones[0].destinoProyecto,null);
  await db.exec('ROLLBACK');
  assert.equal((await guardar(actividad,campo)).tipo,'OK');
  assert.equal((await bandejaInterna(pool,org,campo)).noLeidas,1);
  assert.equal((await guardar(actividad,externo)).tipo,'RESPONSABLE_INVALIDO');
  assert.equal((await guardar(actividad,otroCampo)).tipo,'OK');
  assert.equal((await bandejaInterna(pool,org,campo)).notificaciones[0].destinoProyecto,null);
  assert.deepEqual((await bandejaInterna(pool,org,otroCampo)).notificaciones[0].destinoProyecto,destino);
  assert.equal((await guardar(actividad,campo)).tipo,'OK');
  assert.equal((await bandejaInterna(pool,org,campo)).noLeidas,2);
  assert.equal((await bandejaInterna(pool,org,otroCampo)).noLeidas,1);
  assert.equal((await bandejaInterna(pool,otra,externo)).noLeidas,0);
  const evento=(await db.query<{id:string}>("SELECT id FROM bitacora_auditoria WHERE entidad_id=$1 AND accion='ASIGNAR_ACTIVIDAD' AND valores_nuevos->>'responsable_usuario_id'=$2 LIMIT 1",[actividad,campo])).rows[0].id;
  assert.equal(await registrarEventoProyecto(pool,org,evento),0);
  assert.equal(await registrarEventoProyecto(pool,otra,evento),0);
  assert.equal(await registrarVencimientosActividades(pool,'2026-12-16'),0);
  await db.query("UPDATE proyectos SET estado='PAUSADO' WHERE id=$1",[proyecto]);
  assert.equal(await registrarVencimientosActividades(pool,'2026-12-17'),0);
  await db.query("UPDATE proyectos SET estado='PLANIFICADO' WHERE id=$1",[proyecto]);
  await db.query("UPDATE actividades_programadas SET estado='COMPLETADA' WHERE id=$1",[actividad]);
  assert.equal(await registrarVencimientosActividades(pool,'2026-12-17'),0);
  await db.query("UPDATE actividades_programadas SET estado='PLANIFICADA' WHERE id=$1",[actividad]);
  await db.query("INSERT INTO usuarios_permisos_restringidos(organizacion_id,usuario_id,permiso_id,actualizado_por_usuario_id) SELECT $1,$2,id,$3 FROM permisos WHERE codigo='proyectos.ver'",[org,campo,admin]);
  assert.ok((await bandejaInterna(pool,org,campo)).notificaciones.every(n=>n.destinoProyecto===null));
  assert.equal(await registrarVencimientosActividades(pool,'2026-12-17'),0);
  await db.query("DELETE FROM usuarios_permisos_restringidos WHERE usuario_id=$1",[campo]);
  assert.equal(await registrarVencimientosActividades(pool,'2026-12-17'),1);
  assert.equal(await registrarVencimientosActividades(pool,'2026-12-20'),0);
  assert.equal(await registrarVencimientosActividades(pool,'2026-12-21'),1);
  assert.equal(await registrarVencimientosActividades(pool,'2026-12-22'),0);
  const avisos=await bandejaInterna(pool,org,campo);
  assert.equal(avisos.noLeidas,4);
  for(const aviso of avisos.notificaciones)assert.deepEqual(aviso.destinoProyecto,destino);
  const avance=(await db.query<{id:string}>(`INSERT INTO avances_proyecto(proyecto_id,actividad_id,responsable_usuario_id,porcentaje_avance,comentarios,estado_revision,revisor_usuario_id,revisado_en)
    VALUES($1,$2,$3,100,'Completado','VALIDADO',$4,NOW()) RETURNING id`,[proyecto,actividad,otroCampo,admin])).rows[0].id;
  await db.query("INSERT INTO evidencias(proyecto_id,avance_proyecto_id,tipo_evidencia,archivo_url,tipo_mime) VALUES($1,$2,'FOTOGRAFIA','r2:foto','image/jpeg')",[proyecto,avance]);
  await assert.rejects(finalizarProyecto(pool,proyecto,org,admin,true,true,async(...args)=>{await registrarEventoProyecto(...args);throw new Error('Fallo simulado');}));
  assert.equal((await db.query<{estado:string}>('SELECT estado FROM proyectos WHERE id=$1',[proyecto])).rows[0].estado,'PLANIFICADO');
  assert.equal((await bandejaInterna(pool,org,campo)).noLeidas,4);
  assert.equal((await finalizarProyecto(pool,proyecto,org,admin,true,true,registrarEventoProyecto)).tipo,'OK');
  assert.equal((await finalizarProyecto(pool,proyecto,org,admin,true,true,registrarEventoProyecto)).tipo,'YA_FINALIZADO');
  const cierre=await bandejaInterna(pool,org,campo);
  assert.equal(cierre.noLeidas,5);
  assert.deepEqual(cierre.notificaciones.find(n=>n.tipo==='PROYECTO_FINALIZADO')?.destinoProyecto,
    {...destino,actividadId:null,actividad:null});
  assert.equal((await bandejaInterna(pool,org,otroCampo)).noLeidas,2);
  assert.equal((await bandejaInterna(pool,org,admin)).noLeidas,0);
  assert.equal(await registrarVencimientosActividades(pool,'2026-12-23'),0);
  assert.equal(await reabrirProyecto(pool,proyecto,org,admin,'Prueba de reapertura'),'OK');
  assert.equal((await finalizarProyecto(pool,proyecto,org,admin,true,true,registrarEventoProyecto)).tipo,'OK');
  assert.equal((await bandejaInterna(pool,org,campo)).noLeidas,6);
 }finally{await db.close();}
});
