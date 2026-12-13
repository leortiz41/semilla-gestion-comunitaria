import {databasePool} from '../../config/database.js';
import type {Pool} from 'pg';
import * as repo from './dashboard.repository.js';
import type {PersistenciaDashboard} from './dashboard.ports.js';
import {crearServicioDashboard} from './dashboard.service.js';
import {crearControladoresDashboard} from './dashboard.controller.js';
export function crearPersistenciaDashboard(db:Pick<Pool,'query'>):PersistenciaDashboard{
 return {
  consultarResumenDashboard:(...args)=>repo.consultarResumenDashboard(db,...args),
  consultarFiltrosDashboard:(...args)=>repo.consultarFiltrosDashboard(db,...args),
  consultarEstadisticasDashboard:(...args)=>repo.consultarEstadisticasDashboard(db,...args),
  consultarPreferenciasDashboard:(...args)=>repo.consultarPreferenciasDashboard(db,...args),
  persistirPreferenciasDashboard:(...args)=>repo.persistirPreferenciasDashboard(db,...args),
 };
}
export function componerDashboard(db:Pool|null){
 return crearControladoresDashboard(crearServicioDashboard(db?crearPersistenciaDashboard(db):null));
}
export const {resumen,estadisticas,filtros,leerPreferencias,guardarPreferencias}=componerDashboard(databasePool);
