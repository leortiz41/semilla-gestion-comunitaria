import { fetchConSesion } from '../../../infraestructura/autenticacion/clienteSesion';
import type {Solicitud} from '../tipos/pagos.types';

const API=import.meta.env.VITE_API_URL||'http://localhost:3000/api';
export async function solicitarApi<T>(token:string,ruta:string,opciones:RequestInit={},mensaje='No se pudo completar la operación.'):Promise<T>{
 const headers=new Headers(opciones.headers);
 headers.set('Authorization','Bearer '+token);
 if(!headers.has('Content-Type'))headers.set('Content-Type','application/json');
 const r=await fetchConSesion(API+ruta,{...opciones,headers,cache:'no-store'});
 if(!r.ok){const e=await r.json().catch(()=>({})) as {message?:string};throw Error(e.message||mensaje);}
 return r.status===204?undefined as T:r.json() as Promise<T>;
}
export function solicitarPagos<T>(token:string,ruta:string,opciones:RequestInit={}):Promise<T>{return solicitarApi<T>(token,'/pagos'+ruta,opciones,'No se completó la operación.');}
export function obtenerSolicitudPago(token:string,id:string,signal:AbortSignal){
 return solicitarPagos<{solicitud:Solicitud;puedeRevisar:boolean}>(token,'/solicitudes/'+encodeURIComponent(id),{signal});
}
export function solicitarRevision<T>(token:string,ruta:string,opciones:RequestInit={}):Promise<T>{return solicitarApi<T>(token,'/pagos'+ruta,opciones,'No se pudo completar la revisión.');}
export function solicitarContratos<T>(token:string,ruta:string,opciones:RequestInit={}):Promise<T>{return solicitarApi<T>(token,'/pagos/gestor-contratos'+ruta,opciones);}

export type EvidenciaPago={id:string;tipo:string;mime:string;tamano:number;creadoEn:string};
export function listarEvidenciasPago(token:string,pagoId:string,signal?:AbortSignal){
 return solicitarPagos<{evidencias:EvidenciaPago[]}>(token,`/abonos/${encodeURIComponent(pagoId)}/evidencias`,{signal});
}
export function subirEvidenciaPago(token:string,pagoId:string,tipo:string,archivo:File){
 return solicitarPagos<{id:string}>(token,`/abonos/${encodeURIComponent(pagoId)}/evidencias?tipo=${encodeURIComponent(tipo)}`,{method:'POST',headers:{'Content-Type':archivo.type},body:archivo});
}
export async function descargarEvidenciaPago(token:string,pagoId:string,evidencia:EvidenciaPago){
 const r=await fetchConSesion(API+`/pagos/abonos/${encodeURIComponent(pagoId)}/evidencias/${encodeURIComponent(evidencia.id)}/archivo`,{headers:{Authorization:'Bearer '+token},cache:'no-store'});
 if(!r.ok){const e=await r.json().catch(()=>({}));throw Error(e.message||'No se pudo descargar el documento.');}
 const blob=await r.blob(),url=URL.createObjectURL(blob),enlace=document.createElement('a');
 enlace.href=url;enlace.download='evidencia-'+evidencia.id+(evidencia.mime==='application/pdf'?'.pdf':evidencia.mime==='image/png'?'.png':'.jpg');enlace.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}

export function eliminarEvidenciaPago(token:string,pagoId:string,evidenciaId:string){
 return solicitarPagos<{id:string;limpiezaPendiente:boolean}>(token,`/abonos/${encodeURIComponent(pagoId)}/evidencias/${encodeURIComponent(evidenciaId)}`,{method:'DELETE'});
}
