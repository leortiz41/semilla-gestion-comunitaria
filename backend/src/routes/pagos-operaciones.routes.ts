import { Router } from 'express';
import { databasePool } from '../config/database.js';
import { authenticateAccessToken,requirePermission,requireRole } from '../middleware/auth.middleware.js';
import { esUuid } from '../domain/expediente.js';
import { crearSolicitud,revisarSolicitud } from '../modules/pagos/solicitudes.controller.js';
import { importeValido } from '../domain/controles-financieros.js';

import { registrarAbono,confirmarAbono } from '../modules/pagos/desembolsos.controller.js';

export const pagosOperacionesRouter=Router();
pagosOperacionesRouter.use(
 authenticateAccessToken,requireRole('ADMINISTRADOR','COORDINADOR','CAMPO'),requirePermission('pagos.ver'),
);
const solicitar=[requireRole('ADMINISTRADOR','COORDINADOR','CAMPO'),requirePermission('pagos.ver')];
const gestionar=[requireRole('ADMINISTRADOR','COORDINADOR'),requirePermission('pagos.gestionar')];
const dinero = importeValido;
const texto=(valor:unknown,longitudMaxima:number)=>typeof valor==='string'&&valor.trim().length>0&&valor.trim().length<=longitudMaxima;
const auditar=async(clienteTransaccion:import('pg').PoolClient,usuarioId:string,accion:string,entidad:string,id:string,detalle:object)=>{
 await clienteTransaccion.query(
  `INSERT INTO bitacora_auditoria(usuario_id,accion,nombre_entidad,entidad_id,valores_nuevos)
    VALUES($1,$2,$3,$4,$5::jsonb)`,[usuarioId,accion,entidad,id,JSON.stringify(detalle)]);
};

pagosOperacionesRouter.get('/opciones',async(req,res)=>{
 if(!databasePool){res.status(503).json({message:'Base no disponible.'});return;}
 try{
  const organizacionId=req.auth!.organizacionId;
  const [proyectos,proveedores,personal]=await Promise.all([
   databasePool.query(`SELECT p.id,p.nombre,p.presupuesto_asignado::float8 AS presupuesto
     FROM proyectos p JOIN comunidades c ON c.id=p.comunidad_id
     WHERE c.organizacion_id=$1 AND p.estado NOT IN ('CANCELADO','FINALIZADO')
     ORDER BY p.nombre`,[organizacionId]),
   databasePool.query(`SELECT id,nombre_comercial AS nombre FROM proveedores
     WHERE organizacion_id=$1 AND activo ORDER BY nombre_comercial`,[organizacionId]),
   databasePool.query(`SELECT pc.id,pc.proyecto_id AS "proyectoId",pc.cargo,
     pe.primer_nombre||' '||pe.primer_apellido AS nombre,pc.valor_contrato::float8 AS valor
     FROM personal_contratado pc JOIN proyectos p ON p.id=pc.proyecto_id
     JOIN comunidades c ON c.id=p.comunidad_id AND c.organizacion_id=$1
     JOIN personas pe ON pe.id=pc.persona_id WHERE pc.estado='ACTIVO'
     ORDER BY pe.primer_nombre,pe.primer_apellido`,[organizacionId]),
  ]);
  res.set('Cache-Control','no-store');
  res.json({proyectos:proyectos.rows,proveedores:proveedores.rows,personal:personal.rows});
 }catch(error){console.error('Error en catálogos de pagos:',error);
  res.status(500).json({message:'No se pudieron consultar las opciones.'});}
});

// Contratación de trabajador vinculada a un proyecto, con persona registrada en la misma operación.
pagosOperacionesRouter.post('/contratos',...gestionar,async(req,res)=>{
 const datosSolicitud=req.body||{};
 if(!esUuid(datosSolicitud.proyectoId)||!texto(datosSolicitud.primerNombre,100)||!texto(datosSolicitud.primerApellido,100)||
    !texto(datosSolicitud.cargo,120)||!texto(datosSolicitud.tipoContrato,80)||!dinero(datosSolicitud.valorContrato)){
  res.status(400).json({message:'Completá proyecto, persona, cargo, tipo y valor del contrato.'});return;
 }
 if(!databasePool){res.status(503).json({message:'Base no disponible.'});return;}
 const clienteTransaccion=await databasePool.connect();
 try{
  await clienteTransaccion.query('BEGIN');
  const proyecto=await clienteTransaccion.query(`SELECT p.id FROM proyectos p JOIN comunidades c ON c.id=p.comunidad_id
    WHERE p.id=$1 AND c.organizacion_id=$2 AND p.estado NOT IN ('CANCELADO','FINALIZADO') FOR UPDATE OF p`,
    [datosSolicitud.proyectoId,req.auth!.organizacionId]);
  if(!proyecto.rowCount){await clienteTransaccion.query('ROLLBACK');res.status(404).json({message:'Proyecto no autorizado.'});return;}
  const persona=await clienteTransaccion.query(`INSERT INTO personas(primer_nombre,primer_apellido)
    VALUES($1,$2) RETURNING id`,[datosSolicitud.primerNombre.trim(),datosSolicitud.primerApellido.trim()]);
  const contrato=await clienteTransaccion.query(`INSERT INTO personal_contratado
    (persona_id,proyecto_id,cargo,valor_contrato,tipo_contrato)
    VALUES($1,$2,$3,$4,$5) RETURNING id`,[
    persona.rows[0].id,datosSolicitud.proyectoId,datosSolicitud.cargo.trim(),datosSolicitud.valorContrato,datosSolicitud.tipoContrato.trim()]);
  await auditar(clienteTransaccion,req.auth!.sub,'CREAR_CONTRATO','personal_contratado',contrato.rows[0].id,
    {proyectoId:datosSolicitud.proyectoId,valorContrato:datosSolicitud.valorContrato});
  await clienteTransaccion.query('COMMIT');
  res.status(201).json({id:contrato.rows[0].id});
 }catch(error){await clienteTransaccion.query('ROLLBACK');console.error('Error creando contrato:',error);
  res.status(500).json({message:'No se pudo registrar la contratación.'});
 }finally{clienteTransaccion.release();}
});

pagosOperacionesRouter.post('/solicitudes',...solicitar,crearSolicitud);
pagosOperacionesRouter.post('/solicitudes/:id/revisar',...gestionar,revisarSolicitud);

pagosOperacionesRouter.post('/solicitudes/:id/abonos',...gestionar,registrarAbono);
pagosOperacionesRouter.post('/abonos/:id/confirmar',...gestionar,confirmarAbono);
