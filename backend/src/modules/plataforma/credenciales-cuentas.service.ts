import type {EmisionCredencialesPlataforma} from './credenciales-cuentas.ports.js';

/** Reutiliza la política transaccional existente: no expone contraseñas anteriores. */
export function crearServicioCredencialesCuentasPlataforma(emision: EmisionCredencialesPlataforma | null) {
  function reemitirCredencialDesdePlataforma(
    organizacionId: string, usuarioId: string, superadministradorId: string,
  ) {
    if (!emision) throw new Error('Gestión de plataforma no disponible.');
    return emision.reemitirCredencialTemporalAdministrador(
      { organizacionId, usuarioId, superadministradorId, permitirOtrosRoles: true },
    );
  }
  return {reemitirCredencialDesdePlataforma};
}
