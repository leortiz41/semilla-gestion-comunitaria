import type { Pool } from 'pg';
import { consultarResumenPagos, consultarSolicitudPorId } from './pagos.repository.js';
import { accesoSolicitudes, autorizarRevisionPago } from '../../domain/autorizacion-pagos.js';

export async function obtenerDetalleSolicitud(pool: Pick<Pool,'query'>, actor: {
  organizacionId:string; sub:string; roles:readonly string[]; permisos:readonly string[];
}, id:string) {
  const acceso = accesoSolicitudes(actor);
  if (acceso === 'ninguno') return null;
  const solicitud = await consultarSolicitudPorId(pool,actor.organizacionId,id,acceso === 'gestion' ? null : actor.sub);
  if (!solicitud) return null;
  const puedeRevisar = acceso === 'gestion' && autorizarRevisionPago({
    estadoActual:solicitud.estado, solicitanteId:solicitud.solicitanteId,
    revisorId:actor.sub, rolesVigentes:actor.roles,
  }) === 'PERMITIDA';
  return {solicitud,puedeRevisar};
}

export function obtenerResumenFinanciero(pool: Pick<Pool, 'query'>, organizacionId: string) {
  return consultarResumenPagos(pool, organizacionId);
}
