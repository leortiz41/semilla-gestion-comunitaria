import { databasePool } from '../../config/database.js';
import type { Pool } from 'pg';
import {crearControladoresAvances} from './avances-actividad.controller.js';
import * as servicio0 from './avances-actividad.service.js';
import {crearControladoresCierreProyecto} from './cierre-proyecto.controller.js';
import * as servicio1 from './cierre-proyecto.service.js';
import {crearControladoresConsultasProyectos} from './consultas-proyectos.controller.js';
import * as servicio2 from './consultas-proyectos.service.js';
import {crearControladoresPlanificacionActividad} from './planificacion-actividad.controller.js';
import * as servicio3 from './planificacion-actividad.service.js';

const db=databasePool;
export function componerControladoresAvances(pool:Pool|null){
  return crearControladoresAvances(pool?{
    registrarAvanceActividad:(...args)=>servicio0.registrarAvanceActividad(pool,...args),
    editarAvanceActividad:(...args)=>servicio0.editarAvanceActividad(pool,...args),
    transicionarAvanceActividad:(...args)=>servicio0.transicionarAvanceActividad(pool,...args),
    comprobarTipoDeMetaAvance:(...args)=>servicio0.comprobarTipoDeMetaAvance(pool,...args),
    consultarExcesoDeMeta:(...args)=>servicio0.consultarExcesoDeMeta(pool,...args),
  }:null);
}
export const {obtenerEstadoCierre,confirmarFinalizacionProyecto,confirmarReaperturaProyecto}=crearControladoresCierreProyecto(db?{
  consultarEstadoCierre:(...args)=>servicio1.consultarEstadoCierre(db,...args),
  ejecutarFinalizacionProyecto:(...args)=>servicio1.ejecutarFinalizacionProyecto(db,...args),
  ejecutarReaperturaProyecto:(...args)=>servicio1.ejecutarReaperturaProyecto(db,...args),
}:null);
export const {listarAvancesPendientesRevision,listarCatalogoProyectos}=crearControladoresConsultasProyectos(db?{
  obtenerCatalogoInstitucional:(...args)=>servicio2.obtenerCatalogoInstitucional(db,...args),
  obtenerRevisionPendienteInstitucional:(...args)=>servicio2.obtenerRevisionPendienteInstitucional(db,...args),
}:null);
export const {guardarActividadPlanificada}=crearControladoresPlanificacionActividad(db?{
  guardarPlanificacionActividad:(...args)=>servicio3.guardarPlanificacionActividad(db,...args),
}:null);
