/**
 * Política de revisión de solicitudes de pago.
 * ADMINISTRADOR puede revisar su propia solicitud por decisión funcional.
 * COORDINADOR requiere separación entre solicitante y revisor.
 * Nunca se permite revisar una solicitud sin autor o ya procesada.
 */
export type DecisionRevisionPago = 'PERMITIDA' | 'ESTADO_INVALIDO' | 'SIN_AUTOR' | 'AUTOAPROBACION_RESTRINGIDA';

export function autorizarRevisionPago(datos: {
  estadoActual: string;
  solicitanteId: string | null;
  revisorId: string;
  rolesVigentes: readonly string[];
}): DecisionRevisionPago {
  if (datos.estadoActual !== 'SOLICITADA') return 'ESTADO_INVALIDO';
  if (!datos.solicitanteId) return 'SIN_AUTOR';
  if (datos.solicitanteId === datos.revisorId && !datos.rolesVigentes.includes('ADMINISTRADOR')) {
    return 'AUTOAPROBACION_RESTRINGIDA';
  }
  return 'PERMITIDA';
}
