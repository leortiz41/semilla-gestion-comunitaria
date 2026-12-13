import type {CasosUsoRoles, PersistenciaRolesUsuarios} from './usuarios.ports.js';

export function crearServicioRolesUsuarios(persistencia: PersistenciaRolesUsuarios): CasosUsoRoles {
  return {
    cambiarRolesUsuario(usuarioId, roles, administradorId, organizacionId) {
      return persistencia.actualizarRolesCuenta(usuarioId, roles, administradorId, organizacionId);
    },
  };
}
