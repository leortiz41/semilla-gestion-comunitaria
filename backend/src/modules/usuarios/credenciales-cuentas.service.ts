import type {CasosUsoCredencialesCuentas, DependenciasCredencialesCuentas} from './usuarios.ports.js';

/** Conserva la verificación institucional y reutiliza la política transaccional compartida. */
export function crearServicioCredencialesCuentas(dependencias: DependenciasCredencialesCuentas): CasosUsoCredencialesCuentas {
  return {
    async reemitirCredencialDeCuenta(organizacionId, usuarioId, administradorId) {
      if (!await dependencias.verificarAdministradorActual(administradorId, organizacionId)) {
        return null;
      }
      return dependencias.reemitirCredencialTemporalAdministrador(
        { organizacionId, usuarioId, superadministradorId: administradorId, permitirOtrosRoles: true },
      );
    },
  };
}
