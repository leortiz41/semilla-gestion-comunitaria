import type { CasosUsoUsuarios, PersistenciaConsultasUsuarios } from './usuarios.ports.js';

/** Lecturas de roles y cuentas; las reglas de autorización siguen en middleware. */
export function crearServicioUsuarios(persistencia: PersistenciaConsultasUsuarios): CasosUsoUsuarios {
  return {
    async listarRolesDisponibles() {
      const { rows } = await persistencia.consultarCatalogoRoles();
      return rows;
    },
    async listarCuentasOrganizacion(organizacionId) {
      const { rows } = await persistencia.consultarCuentasOrganizacion(organizacionId);
      return rows;
    },
  };
}
