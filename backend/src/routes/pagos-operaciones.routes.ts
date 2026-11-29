import { Router } from 'express';
import { databasePool } from '../config/database.js';
import { authenticateAccessToken,requirePermission,requireRole } from '../middleware/auth.middleware.js';
import { esUuid } from '../domain/expediente.js';
import { crearSolicitud,revisarSolicitud } from '../modules/pagos/solicitudes.controller.js';
import { importeValido, abonoDentroDelSaldo, solicitudTotalmentePagada } from '../domain/controles-financieros.js';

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

// Registro administrativo de un abono: sin transferencia bancaria externa.
pagosOperacionesRouter.post('/solicitudes/:id/abonos',...gestionar,async(req,res)=>{
 const id=req.params.id,datosSolicitud=req.body||{};
 if(!esUuid(id)||!dinero(datosSolicitud.monto)||!['EFECTIVO','TRANSFERENCIA','CHEQUE','OTRO'].includes(datosSolicitud.metodo)||
    (datosSolicitud.referencia!=null&&(typeof datosSolicitud.referencia!=='string'||datosSolicitud.referencia.length>120))){
  res.status(400).json({message:'Importe, método o referencia inválidos.'});return;
 }
 if(!databasePool){res.status(503).json({message:'Base no disponible.'});return;}
 const clienteTransaccion=await databasePool.connect();
 try{
  await clienteTransaccion.query('BEGIN');
  const {rows}=await clienteTransaccion.query(`SELECT sp.id,sp.estado,sp.valor_solicitado::float8 AS monto
    FROM solicitudes_pago sp JOIN proyectos p ON p.id=sp.proyecto_id
    JOIN comunidades c ON c.id=p.comunidad_id AND c.organizacion_id=$2
    WHERE sp.id=$1 FOR UPDATE OF sp`,[id,req.auth!.organizacionId]);
  if(!rows[0]||!['APROBADA','PAGADA'].includes(rows[0].estado)){
   await clienteTransaccion.query('ROLLBACK');res.status(409).json({message:'Solicitud no aprobada.'});return;
  }
  const {rows:totales}=await clienteTransaccion.query(`SELECT COALESCE(SUM(monto),0)::float8 AS reservado
    FROM pagos WHERE solicitud_pago_id=$1 AND estado_pago<>'ANULADO'`,[id]);
  if(!abonoDentroDelSaldo(rows[0].monto, totales[0].reservado, datosSolicitud.monto)){
   await clienteTransaccion.query('ROLLBACK');res.status(409).json({message:'El abono supera el saldo autorizado.'});return;
  }
  const {rows:pagos}=await clienteTransaccion.query(`INSERT INTO pagos
    (solicitud_pago_id,tipo_pago,monto,metodo_pago,referencia,registrado_por_usuario_id)
    VALUES($1,'ABONO',$2,$3,NULLIF($4,''),$5) RETURNING id`,
    [id,datosSolicitud.monto,datosSolicitud.metodo,typeof datosSolicitud.referencia==='string'?datosSolicitud.referencia.trim():'',req.auth!.sub]);
  await auditar(clienteTransaccion,req.auth!.sub,'REGISTRAR_ABONO','pagos',pagos[0].id,{solicitudId:id,monto:datosSolicitud.monto});
  await clienteTransaccion.query('COMMIT');res.status(201).json({id:pagos[0].id,estado:'REGISTRADO'});
 }catch(error){await clienteTransaccion.query('ROLLBACK');console.error('Error registrando abono:',error);
  res.status(500).json({message:'No se pudo registrar el abono.'});
 }finally{clienteTransaccion.release();}
});

pagosOperacionesRouter.post('/abonos/:id/confirmar',...gestionar,async(req,res)=>{
 const id=req.params.id;
 if(!esUuid(id)){res.status(400).json({message:'Abono no válido.'});return;}
 if(!databasePool){res.status(503).json({message:'Base no disponible.'});return;}
 const clienteTransaccion=await databasePool.connect();
 try{
  await clienteTransaccion.query('BEGIN');
  // Bloquear la solicitud primero para serializar confirmaciones concurrentes.
  const {rows:datos}=await clienteTransaccion.query(`SELECT sp.id AS solicitud_id
    FROM pagos pa JOIN solicitudes_pago sp ON sp.id=pa.solicitud_pago_id
    JOIN proyectos p ON p.id=sp.proyecto_id JOIN comunidades c ON c.id=p.comunidad_id
    WHERE pa.id=$1 AND c.organizacion_id=$2`,[id,req.auth!.organizacionId]);
  if(!datos[0]){await clienteTransaccion.query('ROLLBACK');res.status(404).json({message:'Abono no disponible.'});return;}
  const solicitudId=datos[0].solicitud_id;
  const {rows:solicitudes}=await clienteTransaccion.query(
    'SELECT id,estado,valor_solicitado::float8 AS monto FROM solicitudes_pago WHERE id=$1 FOR UPDATE',
    [solicitudId]);
  const {rows:abonos}=await clienteTransaccion.query(`SELECT id,estado_pago,monto::float8 AS monto,
     registrado_por_usuario_id AS autor FROM pagos WHERE id=$1 AND solicitud_pago_id=$2 FOR UPDATE`,[id,solicitudId]);
  const abono=abonos[0],solicitud=solicitudes[0];
  if(!abono||abono.estado_pago!=='REGISTRADO'||abono.autor===req.auth!.sub||!abono.autor||
    !['APROBADA','PAGADA'].includes(solicitud.estado)){
   await clienteTransaccion.query('ROLLBACK');res.status(409).json({message:'No se puede confirmar este abono o existe autoaprobación.'});return;
  }
  const {rows:sumas}=await clienteTransaccion.query(`SELECT COALESCE(SUM(monto),0)::float8 AS total
    FROM pagos WHERE solicitud_pago_id=$1 AND estado_pago='CONFIRMADO'`,[solicitudId]);
  if(!abonoDentroDelSaldo(solicitud.monto, sumas[0].total, abono.monto)){
   await clienteTransaccion.query('ROLLBACK');res.status(409).json({message:'El abono supera el monto autorizado.'});return;
  }
  await clienteTransaccion.query(`UPDATE pagos SET estado_pago='CONFIRMADO',confirmado_por_usuario_id=$2,
    confirmado_en=NOW(),actualizado_en=NOW() WHERE id=$1`,[id,req.auth!.sub]);
  if(solicitudTotalmentePagada(solicitud.monto, sumas[0].total, abono.monto)){
   await clienteTransaccion.query(`UPDATE solicitudes_pago SET estado='PAGADA',actualizado_en=NOW()
     WHERE id=$1`,[solicitudId]);
  }
  await auditar(clienteTransaccion,req.auth!.sub,'CONFIRMAR_ABONO','pagos',id,{solicitudId:solicitudId,monto:abono.monto});
  await clienteTransaccion.query('COMMIT');res.json({id,estado:'CONFIRMADO'});
 }catch(error){await clienteTransaccion.query('ROLLBACK');console.error('Error confirmando abono:',error);
  res.status(500).json({message:'No se pudo confirmar el abono.'});
 }finally{clienteTransaccion.release();}
});
