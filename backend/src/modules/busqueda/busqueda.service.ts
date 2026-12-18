import {accesoSolicitudes} from '../../domain/autorizacion-pagos.js';
import {tiposPermitidos,type ActorBusqueda,type FilaBusqueda,type TipoBusqueda,type ResultadoBusqueda} from './busqueda.domain.js';
export type BuscarCategoria=(tipo:TipoBusqueda,org:string,tokens:string[],autor:string|null)=>Promise<FilaBusqueda[]>;
export function crearServicioBusqueda(buscar:BuscarCategoria){
 return async(actor:ActorBusqueda,tokens:string[]):Promise<ResultadoBusqueda[]>=>{
  const permitidos=tiposPermitidos(actor);
  const autor=accesoSolicitudes(actor)==='gestion'?null:actor.sub;
  const grupos=await Promise.all(permitidos.map(async tipo=>(await buscar(tipo,actor.organizacionId,tokens,tipo==='pagos'?autor:null)).map(r=>({...r,tipo}))));
  return grupos.flat();
 };
}
