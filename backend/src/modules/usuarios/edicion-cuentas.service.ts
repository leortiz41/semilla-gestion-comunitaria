import type {CasosUsoEdicionCuentas, PersistenciaEdicionCuentas} from './usuarios.ports.js';

export function crearServicioEdicionCuentas(persistencia: PersistenciaEdicionCuentas): CasosUsoEdicionCuentas {
  return {
    cambiarNombreCuenta(usuarioId, nombreVisible, administradorId, organizacionId) {
      return persistencia.actualizarNombreCuenta(usuarioId, nombreVisible, administradorId, organizacionId);
    },
    cambiarEmailCuenta(usuarioId, email, administradorId, organizacionId) {
      return persistencia.actualizarEmailCuenta(usuarioId, email, administradorId, organizacionId);
    },
  };
}
