import type {CasosUsoRetiroCuentas, PersistenciaRetiroCuentas} from './usuarios.ports.js';

export function crearServicioRetiroCuentas(persistencia: PersistenciaRetiroCuentas): CasosUsoRetiroCuentas {
  return {
    retirarCuenta(usuarioId, administradorId, organizacionId) {
      return persistencia.retirarCuentaOrganizacion(usuarioId, administradorId, organizacionId);
    },
  };
}
