import type {Pool} from 'pg';
import type {FiltrosHistorial} from './historial-pagos.domain.js';
import {consultarHistorialPagos} from './historial-pagos.repository.js';
export async function obtenerHistorialPagos(pool:Pool,organizacionId:string,f:FiltrosHistorial){
 const r=await consultarHistorialPagos(pool,organizacionId,f);
 return {...r,pagina:f.pagina,limite:f.limite,paginas:Math.max(1,Math.ceil(r.total/f.limite))};
}
