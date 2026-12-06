import {randomUUID} from 'node:crypto';
import type {Pool} from 'pg';
import {almacenamientoPagosR2,type AlmacenamientoPagos} from './almacenamiento-pagos.port.js';
import {archivoEvidenciaValido,type TipoEvidenciaPago,type MimeEvidenciaPago} from './evidencias-pago.domain.js';
import * as repo from './evidencias-pago.repository.js';
import {auditarAbono} from './desembolsos.repository.js';
export class ErrorEvidenciaPago extends Error{constructor(public status:number,message:string){super(message);}}
type Actor={sub:string;organizacionId:string};
export async function cargarEvidenciaPago(pool:Pool,actor:Actor,pagoId:string,tipo:TipoEvidenciaPago,mime:MimeEvidenciaPago,datos:Buffer,almacenamiento:AlmacenamientoPagos=almacenamientoPagosR2){
 if(!archivoEvidenciaValido(mime,datos))throw new ErrorEvidenciaPago(400,'El archivo no corresponde a un formato admitido o supera 10 MB.');
 const pago=await repo.buscarPagoEvidencia(pool,pagoId,actor.organizacionId);
 if(!pago)throw new ErrorEvidenciaPago(404,'Desembolso no disponible.');
 if(pago.estado_pago!=='REGISTRADO')throw new ErrorEvidenciaPago(409,'Solo se admiten evidencias en desembolsos pendientes de confirmación.');
 if(!almacenamiento.disponible())throw new ErrorEvidenciaPago(503,'Almacenamiento privado no disponible.');
 const id=randomUUID(),clave=`organizaciones/${actor.organizacionId}/pagos/${pagoId}/${id}`;
 await almacenamiento.cargar(clave,mime,datos);
 if(!await almacenamiento.verificar(clave,mime))throw new ErrorEvidenciaPago(502,'No se pudo verificar el documento en R2.');
 const db=await pool.connect();
 try{
 await db.query('BEGIN');
 const vigente=await repo.bloquearPagoEvidencia(db,pagoId,actor.organizacionId);
 if(!vigente||vigente.estado_pago!=='REGISTRADO')throw new ErrorEvidenciaPago(409,'El estado del desembolso cambió durante la carga.');
 await repo.guardarEvidenciaPago(db,{id,pagoId,usuario:actor.sub,tipo,clave,mime,tamano:datos.length});
 await auditarAbono(db,actor.sub,'ADJUNTAR_EVIDENCIA_PAGO',pagoId,{evidenciaId:id,tipo,mime,tamano:datos.length});
 await db.query('COMMIT');return {id,tipo,mime,tamano:datos.length};
 }catch(error){await db.query('ROLLBACK');throw error;}finally{db.release();}
}
export async function consultarEvidenciasPago(pool:Pool,actor:Actor,pagoId:string){
 if(!await repo.buscarPagoEvidencia(pool,pagoId,actor.organizacionId))throw new ErrorEvidenciaPago(404,'Desembolso no disponible.');
 return {evidencias:await repo.listarEvidenciasPago(pool,pagoId,actor.organizacionId)};
}
export async function descargarEvidenciaPago(pool:Pool,actor:Actor,pagoId:string,id:string,almacenamiento:AlmacenamientoPagos=almacenamientoPagosR2){
 const e=await repo.buscarEvidenciaPago(pool,pagoId,id,actor.organizacionId);
 if(!e||e.clave!==`organizaciones/${actor.organizacionId}/pagos/${pagoId}/${id}`)throw new ErrorEvidenciaPago(404,'Evidencia no disponible.');
 const archivo=await almacenamiento.leer(e.clave);
 if(archivo.mime!==e.mime||archivo.datos.length!==e.tamano)throw new ErrorEvidenciaPago(502,'El documento no coincide con su registro.');
 return archivo;
}

export async function eliminarEvidenciaPago(pool:Pool,actor:Actor,pagoId:string,id:string,almacenamiento:AlmacenamientoPagos=almacenamientoPagosR2){
 const db=await pool.connect();
 const clave=`organizaciones/${actor.organizacionId}/pagos/${pagoId}/${id}`;
 try{
 await db.query('BEGIN');
 const pago=await repo.bloquearPagoEvidencia(db,pagoId,actor.organizacionId);
 if(!pago)throw new ErrorEvidenciaPago(404,'Desembolso no disponible.');
 if(pago.estado_pago!=='REGISTRADO')throw new ErrorEvidenciaPago(409,'No se pueden eliminar documentos de un desembolso confirmado o anulado.');
 const e=await repo.buscarEvidenciaPago(db,pagoId,id,actor.organizacionId);
 if(!e||e.clave!==clave)throw new ErrorEvidenciaPago(404,'Evidencia no disponible.');
 if(!await repo.retirarEvidenciaPago(db,pagoId,id))throw new ErrorEvidenciaPago(404,'Evidencia no disponible.');
 await auditarAbono(db,actor.sub,'ELIMINAR_EVIDENCIA_PAGO',pagoId,{evidenciaId:id,tipo:e.tipo,mime:e.mime,tamano:e.tamano});
 await db.query('COMMIT');
 }catch(error){await db.query('ROLLBACK');throw error;}finally{db.release();}
 // El registro se retira primero: nunca dejar una evidencia vigente apuntando
 // a un objeto borrado si falla la transacción SQL.
 try{await almacenamiento.eliminar(clave);return {id,limpiezaPendiente:false};}
 catch(error){console.warn('Limpieza R2 de evidencia pendiente:',id,error instanceof Error?error.name:'Error');return {id,limpiezaPendiente:true};}
}
