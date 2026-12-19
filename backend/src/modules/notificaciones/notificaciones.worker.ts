import type {Pool} from 'pg';
import * as repo from './notificaciones.repository.js';
import type {ResultadoTelegram} from '../../infrastructure/notifications/telegram.service.js';

type Enviar=(chatId:string,mensaje:string)=>Promise<ResultadoTelegram>;
export function resolverResultado(r:ResultadoTelegram,intentos:number):repo.CierreTelegram{
 if(r.estado==='ACEPTADA')return {estado:'ENVIADA',proveedorId:r.proveedorMensajeId};
 if(r.estado==='DESHABILITADA')return {estado:'CANCELADA',error:'CANAL_DESHABILITADO'};
 if(r.estado==='FALLIDA')return {estado:'FALLIDA',error:r.error};
 // Telegram no ofrece idempotencia de sendMessage: un timeout o 5xx puede haber enviado.
 // Solo reintentar automáticamente ante rechazo explícito por límite de frecuencia.
 if(r.error!=='TELEGRAM_LIMITE')return {estado:'FALLIDA',error:'RESULTADO_INCIERTO_'+r.error};
 if(intentos>=5)return {estado:'FALLIDA',error:r.error};
 return {estado:'PENDIENTE',error:r.error,segundos:Math.min(2147483647,Math.max(30*2**(intentos-1),r.retryAfterSeconds??0))};
}
export async function procesarTelegram(db:Pick<Pool,'query'>,enviar:Enviar){
 await repo.recuperarLeasesVencidos(db);
 const trabajo=await repo.reclamarTelegram(db);
 if(!trabajo)return false;
 const chat=await repo.destinatarioTelegram(db,trabajo);
 if(!chat){await repo.cerrarTelegram(db,trabajo,{estado:'CANCELADA',error:'DESTINATARIO_NO_AUTORIZADO'});return true;}
 const resultado=await enviar(chat,trabajo.mensaje);
 await repo.cerrarTelegram(db,trabajo,resolverResultado(resultado,trabajo.intentos));
 return true;
}
export function iniciarWorkerTelegram(db:Pick<Pool,'query'>,enviar:Enviar,intervaloMs=15000){
 let ocupado=false;
 const tick=async()=>{
  if(ocupado)return;
  ocupado=true;
  try{await procesarTelegram(db,enviar);}catch{console.warn('Error procesando cola Telegram.');}finally{ocupado=false;}
 };
 const timer=setInterval(()=>{void tick();},intervaloMs);
 timer.unref();
 return ()=>clearInterval(timer);
}
