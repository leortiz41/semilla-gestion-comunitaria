import {hashPassword} from '../../security/password.js';
import {generarContrasenaTemporal,ErrorCredencialTemporal,type ConjuntoConexionesCredencialesTemporales,type CuentaConCredencialTemporal} from './credenciales.domain.js';
export {generarContrasenaTemporal,ErrorCredencialTemporal} from './credenciales.domain.js';
export type {ClienteCredencialesTemporales,ConjuntoConexionesCredencialesTemporales,CuentaConCredencialTemporal} from './credenciales.domain.js';
import * as repo from './credenciales.repository.js';
export async function reemitirCredencialTemporalAdministrador(
  entrada: { organizacionId: string; usuarioId: string; superadministradorId: string; permitirOtrosRoles?: boolean },
  conexiones: ConjuntoConexionesCredencialesTemporales,
): Promise<{ cuenta: CuentaConCredencialTemporal; contrasenaTemporal: string }> {
  const contrasenaTemporal = generarContrasenaTemporal();
  const hashContrasena = await hashPassword(contrasenaTemporal);
  const cliente = await conexiones.connect();
  let transaccionAbierta = false;

  try {
    await cliente.query('BEGIN');
    transaccionAbierta = true;

    const organizacion = await repo.bloquearOrganizacion(cliente,entrada.organizacionId);
    if (!organizacion.rows.length) {
      throw new ErrorCredencialTemporal(404, 'La organización no existe o está inactiva.');
    }

    const usuario = await repo.bloquearCuenta(cliente,entrada.usuarioId,entrada.organizacionId);
    if (!usuario.rows.length || !usuario.rows[0].activo) {
      throw new ErrorCredencialTemporal(404, 'La cuenta no existe o está inactiva.');
    }

    const roles = await repo.consultarRoles(cliente,entrada.usuarioId);
    const perfiles = roles.rows.map((rol) => rol.nombre);
    if (perfiles.includes('SUPERADMINISTRADOR')) {
      throw new ErrorCredencialTemporal(403, 'La cuenta de superadministración no se gestiona desde las organizaciones.');
    }
    if (!entrada.permitirOtrosRoles && !perfiles.includes('ADMINISTRADOR')) {
      throw new ErrorCredencialTemporal(409, 'Solo se pueden reemitir credenciales para administradores de la organización.');
    }

    await repo.actualizarCredencial(cliente,hashContrasena,entrada.usuarioId);
    await repo.revocarSesiones(cliente,entrada.usuarioId);
    await repo.auditarCredencial(cliente,entrada.superadministradorId,entrada.usuarioId,JSON.stringify({organizacionId:entrada.organizacionId,email:usuario.rows[0].email}),entrada.permitirOtrosRoles?'REEMITIR_CREDENCIAL_TEMPORAL':'PLATAFORMA_REEMITIR_CREDENCIAL_TEMPORAL');

    await cliente.query('COMMIT');
    transaccionAbierta = false;
    return {
      cuenta: {
        id: usuario.rows[0].id,
        email: usuario.rows[0].email,
        activo: true,
        debeCambiarContrasena: true,
        roles: perfiles,
      },
      contrasenaTemporal,
    };
  } catch (error) {
    if (transaccionAbierta) {
      await cliente.query('ROLLBACK');
    }
    if (error instanceof ErrorCredencialTemporal) {
      throw error;
    }
    throw new ErrorCredencialTemporal(500, 'No fue posible emitir una nueva credencial temporal.');
  } finally {
    cliente.release();
  }
}
