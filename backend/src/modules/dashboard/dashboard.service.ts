import type {SeleccionDashboard} from './dashboard.domain.js';
import type {PersistenciaDashboard} from './dashboard.ports.js';
export type {ResumenDashboard,FiltrosDashboard,SeleccionDashboard,EstadisticasDashboard} from './dashboard.domain.js';
export function crearServicioDashboard(repo:PersistenciaDashboard|null){
 function persistencia(){if(!repo)throw new Error('La base de datos no está configurada.');return repo;}
 function obtenerResumenDashboard(organizacionId:string){return persistencia().consultarResumenDashboard(organizacionId);}
 function obtenerFiltrosDashboard(organizacionId:string){return persistencia().consultarFiltrosDashboard(organizacionId);}
 function obtenerEstadisticasDashboard(organizacionId:string,filtros:SeleccionDashboard={}){return persistencia().consultarEstadisticasDashboard(organizacionId,filtros);}
 function obtenerPreferenciasDashboard(usuarioId:string,organizacionId:string){return persistencia().consultarPreferenciasDashboard(usuarioId,organizacionId);}
 function guardarPreferenciasDashboard(usuarioId:string,organizacionId:string,configuracion:unknown){return persistencia().persistirPreferenciasDashboard(usuarioId,organizacionId,configuracion);}
 return {obtenerResumenDashboard,obtenerFiltrosDashboard,obtenerEstadisticasDashboard,obtenerPreferenciasDashboard,guardarPreferenciasDashboard};
}
