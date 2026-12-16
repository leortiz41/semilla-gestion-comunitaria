import type { Pool } from 'pg';
import { autorizarRevisionPago } from '../../domain/autorizacion-pagos.js';
import { presupuestoDisponible } from '../../domain/controles-financieros.js';
import * as repo from './solicitudes.repository.js';

export class ErrorSolicitudPago extends Error {
 constructor(public status:number,message:string){super(message);}
}
type Actor={organizacionId:string;sub:string;roles:readonly string[]};
export type NuevaSolicitudPago={proyectoId:string;destinatarioTipo:string;destinatarioId:string;concepto:string;monto:number};
export async function crearSolicitudPago(pool:Pool,actor:Actor,datos:NuevaSolicitudPago,notificarNueva?:(db:import('pg').PoolClient,org:string,solicitante:string,id:string)=>Promise<number>) {
 const db=await pool.connect();
 try{
  await db.query('BEGIN');
  if(!(await repo.bloquearProyectoSolicitud(db,datos.proyectoId,actor.organizacionId)).rowCount)throw new ErrorSolicitudPago(404,'Proyecto no autorizado.');
  if(!(await repo.consultarDestinatario(db,datos.destinatarioTipo,datos.destinatarioId,datos.proyectoId,actor.organizacionId)).rowCount)throw new ErrorSolicitudPago(409,'Beneficiario no disponible para el proyecto.');
  const id=await repo.insertarSolicitud(db,datos,actor.sub);
  await repo.auditarSolicitud(db,actor.sub,'SOLICITAR_PAGO',id,{proyectoId:datos.proyectoId,monto:datos.monto,destinatarioTipo:datos.destinatarioTipo});
  if(notificarNueva)await notificarNueva(db,actor.organizacionId,actor.sub,id);
  await db.query('COMMIT');return {id};
 }catch(error){await db.query('ROLLBACK');throw error;}finally{db.release();}
}
export async function revisarSolicitudPago(pool:Pool,actor:Actor,id:string,estado:'APROBADA'|'RECHAZADA',motivo:string,notificar?:(correo:string)=>Promise<boolean>,encolar?:(db:import('pg').PoolClient,organizacionId:string,usuarioId:string,solicitudId:string)=>Promise<number>,registrarInterna?:(db:import('pg').PoolClient,organizacionId:string,usuarioId:string,solicitudId:string,estado:'APROBADA'|'RECHAZADA')=>Promise<number>) {
 const db=await pool.connect();
 try{
  await db.query('BEGIN');
  const solicitud=await repo.bloquearSolicitudRevision(db,id,actor.organizacionId);
  if(!solicitud)throw new ErrorSolicitudPago(404,'Solicitud no disponible.');
  const decision=autorizarRevisionPago({estadoActual:solicitud.estado,solicitanteId:solicitud.autor,revisorId:actor.sub,rolesVigentes:actor.roles});
  if(decision!=='PERMITIDA'){
   const mensajes:Record<Exclude<typeof decision,'PERMITIDA'>,string>={
    ESTADO_INVALIDO:'La solicitud ya fue revisada y no puede volver a procesarse.',
    SIN_AUTOR:'La solicitud no tiene un solicitante registrado.',
    AUTOAPROBACION_RESTRINGIDA:'Para COORDINADOR, la solicitud debe revisarla otro usuario. El rol ADMINISTRADOR puede revisar su propia solicitud.',
   };
   throw new ErrorSolicitudPago(409,mensajes[decision]);
  }
  if(estado==='APROBADA'&&!presupuestoDisponible(solicitud.presupuesto,await repo.consultarCompromisos(db,solicitud.proyecto_id),solicitud.monto))throw new ErrorSolicitudPago(409,'El proyecto no tiene presupuesto suficiente para aprobar esta solicitud.');
  await repo.actualizarRevision(db,id,estado,actor.sub,motivo);
  await repo.auditarSolicitud(db,actor.sub,'REVISAR_SOLICITUD',id,{estado,motivo,autoRevision:solicitud.autor===actor.sub,rolAdministrador:actor.roles.includes('ADMINISTRADOR')});
  if(solicitud.autor&&registrarInterna) await registrarInterna(db,actor.organizacionId,solicitud.autor,id,estado);
  if(estado==='APROBADA'&&solicitud.autor&&encolar) await encolar(db,actor.organizacionId,solicitud.autor,id);
  let correo:string|null=null;
  if(estado==='APROBADA'&&solicitud.autor&&notificar) correo=await repo.consultarCorreoSolicitante(db,solicitud.autor,actor.organizacionId);
  await db.query('COMMIT');
  if(correo&&notificar){try{await notificar(correo);}catch{console.warn('No fue posible enviar la notificación de aprobación.');}}
  return {id,estado};
 }catch(error){await db.query('ROLLBACK');throw error;}finally{db.release();}
}
