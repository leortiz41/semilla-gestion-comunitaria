import {validarEntrega,evidenciasRequeridas,puedeConfirmarEntrega,type DatosEntrega} from './confirmacion-pago.domain.js';
import {almacenamientoPagosR2,type AlmacenamientoPagos} from './almacenamiento-pagos.port.js';
import type {Pool,PoolClient} from 'pg';
import {abonoDentroDelSaldo,solicitudTotalmentePagada} from '../../domain/controles-financieros.js';
import * as repo from './desembolsos.repository.js';
export class ErrorDesembolso extends Error{constructor(public status:number,message:string){super(message);}}
type Actor={sub:string;organizacionId:string};
async function transaccion<T>(pool:Pool,operacion:(db:PoolClient)=>Promise<T>):Promise<T>{
 const db=await pool.connect();try{await db.query('BEGIN');const resultado=await operacion(db);await db.query('COMMIT');return resultado;}catch(error){await db.query('ROLLBACK');throw error;}finally{db.release();}
}
export function registrarDesembolso(pool:Pool,actor:Actor,id:string,d:{monto:number;metodo:string;referencia:string}){
 return transaccion(pool,async db=>{
 const solicitud=await repo.bloquearSolicitud(db,id,actor.organizacionId);
 if(!solicitud||!['APROBADA','PAGADA'].includes(solicitud.estado))throw new ErrorDesembolso(409,'Solicitud no aprobada.');
 if(!abonoDentroDelSaldo(solicitud.monto,await repo.totalAbonos(db,id,false),d.monto))throw new ErrorDesembolso(409,'El abono supera el saldo autorizado.');
 const pagoId=await repo.insertarAbono(db,id,d,actor.sub);
 await repo.auditarAbono(db,actor.sub,'REGISTRAR_ABONO',pagoId,{solicitudId:id,monto:d.monto});
 return {id:pagoId,estado:'REGISTRADO'};
 });
}
export function confirmarDesembolso(pool:Pool,actor:Actor&{roles:readonly string[]},id:string,d:DatosEntrega,almacenamiento:AlmacenamientoPagos=almacenamientoPagosR2){
 if(!validarEntrega(d))throw new ErrorDesembolso(400,'Fecha efectiva, receptor u observaciones inválidos.');
 return transaccion(pool,async db=>{
 const solicitudId=await repo.buscarSolicitudAbono(db,id,actor.organizacionId);
 if(!solicitudId)throw new ErrorDesembolso(404,'Abono no disponible.');
 const solicitud=await repo.bloquearSolicitud(db,solicitudId,actor.organizacionId);
 const abono=await repo.bloquearAbono(db,id,solicitudId);
 if(!solicitud||!abono||abono.estado_pago!=='REGISTRADO'||!abono.autor||!['APROBADA','PAGADA'].includes(solicitud.estado))throw new ErrorDesembolso(409,'No se puede confirmar este abono o existe autoaprobación.');
 if(!puedeConfirmarEntrega(actor.roles,abono.autor,actor.sub))throw new ErrorDesembolso(403,'El coordinador no puede confirmar su propio desembolso.');
 const requeridas=evidenciasRequeridas(abono.metodo);
 if(!requeridas)throw new ErrorDesembolso(409,'Método de pago sin política documental.');
 const docs=await repo.documentosConfirmacion(db,id);
 if(requeridas.some(tipo=>!docs.some(doc=>doc.tipo===tipo)))throw new ErrorDesembolso(409,'Falta evidencia obligatoria: '+requeridas.filter(tipo=>!docs.some(doc=>doc.tipo===tipo)).join(', '));
 if(!almacenamiento.disponible())throw new ErrorDesembolso(503,'Almacenamiento privado no disponible.');
 const respaldo:string[]=[];
 for(const tipo of requeridas){
 let encontrado=false;
 for(const doc of docs.filter(x=>x.tipo===tipo)){
 if(doc.clave===`organizaciones/${actor.organizacionId}/pagos/${id}/${doc.id}`&&await almacenamiento.verificar(doc.clave,doc.mime)){respaldo.push(doc.id);encontrado=true;break;}
 }
 if(!encontrado)throw new ErrorDesembolso(409,'No se pudo verificar la evidencia obligatoria: '+tipo);
 }
 const auto=abono.autor===actor.sub;
 const total=await repo.totalAbonos(db,solicitudId,true);
 if(!abonoDentroDelSaldo(solicitud.monto,total,abono.monto))throw new ErrorDesembolso(409,'El abono supera el monto autorizado.');
 await repo.confirmarAbono(db,id,actor.sub,d,auto);
 if(solicitudTotalmentePagada(solicitud.monto,total,abono.monto))await repo.cerrarSolicitud(db,solicitudId);
 await repo.auditarAbono(db,actor.sub,auto?'AUTOCONFIRMAR_ABONO':'CONFIRMAR_ABONO',id,{solicitudId,monto:abono.monto,fechaEntrega:d.fechaEntrega,receptor:d.receptor.trim(),observaciones:d.observaciones.trim(),autoconfirmado:auto,evidencias:respaldo});
 return {id,estado:'CONFIRMADO'};
 });
}
