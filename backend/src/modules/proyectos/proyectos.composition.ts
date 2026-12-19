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
async function enTransaccion<T>(pool:Pool, ejecutar:(db:Pick<Pool,'query'>)=>Promise<T>):Promise<T>{
  const cliente=await pool.connect();
  try{
    await cliente.query('BEGIN');
    const resultado=await ejecutar(cliente);
    await cliente.query('COMMIT');
    return resultado;
  }catch(error){await cliente.query('ROLLBACK');throw error;}
  finally{cliente.release();}
}

export function componerControladoresAvances(pool:Pool|null,notificar?:servicio0.NotificarAvance){
  return crearControladoresAvances(pool?{
    registrarAvanceActividad:(...args)=>servicio0.registrarAvanceActividad(pool,...args),
    editarAvanceActividad:(proyecto,actividad,avance,org,usuario,datos,correccion,motivo)=>
      notificar && correccion
        ? enTransaccion(pool,db=>servicio0.editarAvanceActividad(db,proyecto,actividad,avance,org,usuario,datos,correccion,motivo,notificar))
        : servicio0.editarAvanceActividad(pool,proyecto,actividad,avance,org,usuario,datos,correccion,motivo),
    transicionarAvanceActividad:(proyecto,actividad,avance,org,usuario,accion,motivo,autorrevision)=>
      notificar
        ? enTransaccion(pool,db=>servicio0.transicionarAvanceActividad(db,proyecto,actividad,avance,org,usuario,accion,motivo,autorrevision,notificar))
        : servicio0.transicionarAvanceActividad(pool,proyecto,actividad,avance,org,usuario,accion,motivo,autorrevision),
    comprobarTipoDeMetaAvance:(...args)=>servicio0.comprobarTipoDeMetaAvance(pool,...args),
    consultarExcesoDeMeta:(...args)=>servicio0.consultarExcesoDeMeta(pool,...args),
  }:null);
}
export function componerCierreProyecto(db:Pool|null,notificar?:servicio3.NotificarProyecto){return crearControladoresCierreProyecto(db?{
  consultarEstadoCierre:(...args)=>servicio1.consultarEstadoCierre(db,...args),
  ejecutarFinalizacionProyecto:(solicitud)=>servicio1.ejecutarFinalizacionProyecto(db,solicitud,notificar),
  ejecutarReaperturaProyecto:(...args)=>servicio1.ejecutarReaperturaProyecto(db,...args),
}:null);}
export const {obtenerEstadoCierre,confirmarFinalizacionProyecto,confirmarReaperturaProyecto}=componerCierreProyecto(db);
export const {listarAvancesPendientesRevision,listarCatalogoProyectos}=crearControladoresConsultasProyectos(db?{
  obtenerCatalogoInstitucional:(...args)=>servicio2.obtenerCatalogoInstitucional(db,...args),
  obtenerRevisionPendienteInstitucional:(...args)=>servicio2.obtenerRevisionPendienteInstitucional(db,...args),
}:null);
export function componerPlanificacionProyecto(db:Pool|null,notificar?:servicio3.NotificarProyecto){return crearControladoresPlanificacionActividad(db?{
  guardarPlanificacionActividad:(proyecto,actividad,org,datos,actor)=>notificar
    ? enTransaccion(db,cliente=>servicio3.guardarPlanificacionActividad(cliente,proyecto,actividad,org,datos,actor,notificar))
    : servicio3.guardarPlanificacionActividad(db,proyecto,actividad,org,datos,actor),
}:null);}
export const {guardarActividadPlanificada}=componerPlanificacionProyecto(db);
