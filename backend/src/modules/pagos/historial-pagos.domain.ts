import {esFecha} from '../../domain/fecha.js';
export type FiltrosHistorial={busqueda:string;estado:string;desde:string;hasta:string;pagina:number;limite:number};
export function interpretarFiltrosHistorial(q:Record<string,unknown>):FiltrosHistorial|null{
 const texto=(v:unknown)=>v===undefined?'':typeof v==='string'?v.trim():null;
 const busqueda=texto(q.busqueda),estado=texto(q.estado),desde=texto(q.desde),hasta=texto(q.hasta);
 const entero=(v:unknown,def:number,max:number)=>v===undefined?def:typeof v==='string'&&/^\d+$/.test(v)&&Number.isSafeInteger(Number(v))&&Number(v)>=1&&Number(v)<=max?Number(v):null;
 const pagina=entero(q.pagina,1,1000000),limite=entero(q.limite,20,100);
 if(busqueda===null||busqueda.length>180||estado===null||!['','REGISTRADO','CONFIRMADO','ANULADO'].includes(estado)||desde===null||hasta===null||(desde&&!esFecha(desde))||(hasta&&!esFecha(hasta))||(desde&&hasta&&desde>hasta)||pagina===null||limite===null)return null;
 return {busqueda,estado,desde,hasta,pagina,limite};
}
