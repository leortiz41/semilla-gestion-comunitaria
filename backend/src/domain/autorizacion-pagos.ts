export type AccesoSolicitudes = 'ninguno' | 'propias' | 'gestion';

/** Se evalúa con la sesión vigente tanto en la campana como al abrir la solicitud. */
export function accesoSolicitudes({roles, permisos}: {
  roles: readonly string[]; permisos: readonly string[];
}): AccesoSolicitudes {
  if (!permisos.includes('pagos.ver') || roles.some(r => r === 'DONANTE' || r === 'CONSULTA')) return 'ninguno';
  const gestor = roles.includes('ADMINISTRADOR') || roles.includes('COORDINADOR');
  if (gestor && permisos.includes('pagos.gestionar')) return 'gestion';
  return gestor || roles.includes('CAMPO') ? 'propias' : 'ninguno';
}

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
