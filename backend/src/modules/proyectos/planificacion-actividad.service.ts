import type { Pool } from 'pg';
import type { DatosPlanificacionActividad } from './planificacion-actividad.domain.js';
import {
  guardarActividadEnRepositorio, existeProyectoEnOrganizacion, consultarSaldoActividad,
  consultarAsignacionPrevia, auditarAsignacionActividad,
} from './proyectos.repository.js';

type Consultable = Pick<Pool, 'query'>;
export type NotificarProyecto = (db:Consultable, org:string, auditoriaId:string)=>Promise<number>;

export type ResultadoPlanificacion =
  | { tipo: 'OK'; actividad: Record<string, unknown> }
  | { tipo: 'NO_ENCONTRADO' }
  | { tipo: 'PRESUPUESTO_INSUFICIENTE' }
  | { tipo: 'RESPONSABLE_INVALIDO' };

/** Orquesta el caso de uso y traduce fallos de persistencia a resultados de negocio. */
export async function guardarPlanificacionActividad(
  pool: Consultable, proyectoId: string, actividadId: string | null,
  organizacionId: string, datos: DatosPlanificacionActividad, actor?:string, notificar?:NotificarProyecto,
): Promise<ResultadoPlanificacion> {
  const valores = [
    proyectoId, organizacionId, datos.nombre, datos.descripcion,
    datos.estado, datos.fechaInicio, datos.fechaFin, actividadId,
    datos.presupuestoEstimado, datos.responsableAsignadoId, datos.metaCantidad,
    datos.unidadMedida, datos.pesoResultado,
  ];
  const anterior = actor && notificar ? await consultarAsignacionPrevia(pool,proyectoId,organizacionId,actividadId) : null;
  const rows = await guardarActividadEnRepositorio(pool, actividadId, valores);
  if (rows.length) {
    if(actor && notificar && datos.responsableAsignadoId && anterior !== datos.responsableAsignadoId){
      const evento=await auditarAsignacionActividad(pool,rows[0].id,actor,anterior,datos.responsableAsignadoId);
      await notificar(pool,organizacionId,evento);
    }
    return { tipo: 'OK', actividad: rows[0] };
  }
  const existe = await existeProyectoEnOrganizacion(pool, proyectoId, organizacionId);
  if (!existe) return { tipo: 'NO_ENCONTRADO' };
  const saldos = await consultarSaldoActividad(pool, proyectoId, organizacionId, actividadId);
  if (saldos.length && Number(datos.presupuestoEstimado ?? 0) >
      Number(saldos[0].presupuesto) - Number(saldos[0].asignado)) {
    return { tipo: 'PRESUPUESTO_INSUFICIENTE' };
  }
  return { tipo: 'RESPONSABLE_INVALIDO' };
}
