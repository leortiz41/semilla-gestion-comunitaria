import { fetchConSesion } from '../../infraestructura/autenticacion/clienteSesion';
const API=import.meta.env.VITE_API_URL||'http://localhost:3000/api';
export type FiltrosAuditoria={desde:string;hasta:string;usuario:string;accion:string;entidad:string};
export type EventoAuditoria={id:string;accion:string;entidad:string;entidadId:string|null;fecha:string;usuario:string;usuarioId:string;antes:unknown;despues:unknown};
export type ResumenAuditoria={totales:{total:number;hoy:number;semana:number;actores:number};acciones:{accion:string;total:number}[];entidades:{entidad:string;total:number}[];usuarios:{id:string;email:string}[]};
export type EventosAuditoria={total:number;pagina:number;tamano:number;eventos:EventoAuditoria[]};
export function consulta(filtros:FiltrosAuditoria,pagina?:number){const p=new URLSearchParams();Object.entries(filtros).forEach(([k,v])=>{if(v)p.set(k,v)});if(pagina)p.set('pagina',String(pagina));return p.toString();}
async function pedir(token:string,ruta:string,signal?:AbortSignal){const r=await fetchConSesion(API+'/auditoria/'+ruta,{headers:{Authorization:'Bearer '+token},cache:'no-store',signal});if(!r.ok){const e=await r.json().catch(()=>({}));throw new Error(e.message||'No se pudo consultar auditoría.');}return r;}
export async function resumen(token:string,signal?:AbortSignal):Promise<ResumenAuditoria>{return (await pedir(token,'resumen',signal)).json();}
export async function eventos(token:string,filtros:FiltrosAuditoria,pagina:number,signal?:AbortSignal):Promise<EventosAuditoria>{return (await pedir(token,'eventos?'+consulta(filtros,pagina),signal)).json();}
export async function exportar(token:string,filtros:FiltrosAuditoria){return (await pedir(token,'exportar.csv?'+consulta(filtros))).blob();}
