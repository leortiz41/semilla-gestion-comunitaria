import {databasePool} from '../../config/database.js';
import type {SeleccionDashboard} from './dashboard.domain.js';
import * as repo from './dashboard.repository.js';
export type {ResumenDashboard,FiltrosDashboard,SeleccionDashboard,EstadisticasDashboard} from './dashboard.domain.js';
function obtenerPool(){if(!databasePool)throw new Error('La base de datos no está configurada.');return databasePool;}
export function obtenerResumenDashboard(organizacionId:string){return repo.consultarResumenDashboard(obtenerPool(),organizacionId);}
export function obtenerFiltrosDashboard(organizacionId:string){return repo.consultarFiltrosDashboard(obtenerPool(),organizacionId);}
export function obtenerEstadisticasDashboard(organizacionId:string,filtros:SeleccionDashboard={}){return repo.consultarEstadisticasDashboard(obtenerPool(),organizacionId,filtros);}
export function obtenerPreferenciasDashboard(usuarioId:string,organizacionId:string){return repo.consultarPreferenciasDashboard(obtenerPool(),usuarioId,organizacionId);}
export function guardarPreferenciasDashboard(usuarioId:string,organizacionId:string,configuracion:unknown){return repo.persistirPreferenciasDashboard(obtenerPool(),usuarioId,organizacionId,configuracion);}
