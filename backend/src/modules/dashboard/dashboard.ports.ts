import type {ResumenDashboard,FiltrosDashboard,SeleccionDashboard,EstadisticasDashboard} from './dashboard.domain.js';
export interface PersistenciaDashboard {
 consultarResumenDashboard(organizacionId:string):Promise<ResumenDashboard>;
 consultarFiltrosDashboard(organizacionId:string):Promise<FiltrosDashboard>;
 consultarEstadisticasDashboard(organizacionId:string,filtros:SeleccionDashboard):Promise<EstadisticasDashboard>;
 consultarPreferenciasDashboard(usuarioId:string,organizacionId:string):Promise<unknown>;
 persistirPreferenciasDashboard(usuarioId:string,organizacionId:string,configuracion:unknown):Promise<boolean>;
}
