import { randomBytes } from 'node:crypto';
import { hashPassword } from '../../security/password.js';
import type {CasosUsoCuentas, PersistenciaAltaCuenta, DatosCuentaOrganizacion} from './usuarios.ports.js';

export class AdministradorInactivoError extends Error {
  constructor() { super('ADMINISTRADOR_INACTIVO'); }
}

/** Genera la credencial temporal únicamente después de validar al administrador. */
export function crearServicioCuentas(persistencia: PersistenciaAltaCuenta): CasosUsoCuentas {
async function crearCuentaOrganizacion(
  datos: DatosCuentaOrganizacion,
  administradorId: string, organizacionId: string,
) {
  if (!await persistencia.verificarAdministradorActual(administradorId, organizacionId)) {
    throw new AdministradorInactivoError();
  }
  const contrasenaTemporal = 'Aa1-' + randomBytes(18).toString('base64url');
  const hash = await hashPassword(contrasenaTemporal);
  const cuenta = await persistencia.insertarCuentaOrganizacion({
    ...datos, hash, organizacionId, administradorId,
  });
  return { cuenta, contrasenaTemporal };
}

return {crearCuentaOrganizacion};
}
