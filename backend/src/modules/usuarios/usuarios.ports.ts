// Contratos de casos de uso sin conexión de persistencia.
// El último parámetro de los servicios existentes es la conexión opcional.
type SinConexion<F> = F extends (...args:infer A)=>infer R ? Required<A> extends [...infer P,unknown] ? (...args:P)=>R : never : never;
export interface CasosUsoCredencialesCuentas {
  reemitirCredencialDeCuenta: SinConexion<typeof import('./credenciales-cuentas.service.js').reemitirCredencialDeCuenta>;
}
export interface DatosCuentaOrganizacion {
  email: string;
  roles: string[];
  nombreVisible: string;
}

export interface AltaCuenta extends DatosCuentaOrganizacion {
  hash: string;
  organizacionId: string;
  administradorId: string;
}

export interface PersistenciaAltaCuenta {
  verificarAdministradorActual(usuarioId: string, organizacionId: string): Promise<boolean>;
  insertarCuentaOrganizacion(datos: AltaCuenta): Promise<Record<string, unknown>>;
}

export interface CasosUsoCuentas {
  crearCuentaOrganizacion(datos: DatosCuentaOrganizacion, administradorId: string, organizacionId: string): Promise<{
    cuenta: Record<string, unknown>;
    contrasenaTemporal: string;
  }>;
}
export type ResultadoEdicionCuenta =
  | { estado: 'ADMINISTRACION_NO_AUTORIZADA' }
  | { estado: 'NO_ENCONTRADO' }
  | { estado: 'CUENTA_PROTEGIDA' }
  | { estado: 'ACTUALIZADO' };

export interface PersistenciaEdicionCuentas {
  actualizarNombreCuenta(usuarioId: string, nombreVisible: string, administradorId: string, organizacionId: string): Promise<ResultadoEdicionCuenta>;
  actualizarEmailCuenta(usuarioId: string, email: string, administradorId: string, organizacionId: string): Promise<ResultadoEdicionCuenta>;
}

export interface CasosUsoEdicionCuentas {
  cambiarNombreCuenta(usuarioId: string, nombreVisible: string, administradorId: string, organizacionId: string): Promise<ResultadoEdicionCuenta>;
  cambiarEmailCuenta(usuarioId: string, email: string, administradorId: string, organizacionId: string): Promise<ResultadoEdicionCuenta>;
}
export type ResultadoRetiroCuenta =
  | { estado: 'ADMINISTRACION_NO_AUTORIZADA' }
  | { estado: 'NO_ENCONTRADO' }
  | { estado: 'CUENTA_PROTEGIDA' }
  | { estado: 'YA_RETIRADA' }
  | { estado: 'ULTIMO_ADMINISTRADOR' }
  | { estado: 'RETIRADA'; id: string };

export interface PersistenciaRetiroCuentas {
  retirarCuentaOrganizacion(usuarioId: string, administradorId: string, organizacionId: string): Promise<ResultadoRetiroCuenta>;
}

export interface CasosUsoRetiroCuentas {
  retirarCuenta(usuarioId: string, administradorId: string, organizacionId: string): Promise<ResultadoRetiroCuenta>;
}
export type ResultadoCambioRoles =
  | { estado: 'NO_ENCONTRADO' }
  | { estado: 'CUENTA_PROTEGIDA' }
  | { estado: 'ADMINISTRACION_NO_AUTORIZADA' }
  | { estado: 'ULTIMO_ADMINISTRADOR' }
  | { estado: 'ACTUALIZADO'; roles: string[] };

export interface PersistenciaRolesUsuarios {
  actualizarRolesCuenta(usuarioId: string, roles: string[], administradorId: string, organizacionId: string): Promise<ResultadoCambioRoles>;
}

export interface CasosUsoRoles {
  cambiarRolesUsuario(usuarioId: string, roles: string[], administradorId: string, organizacionId: string): Promise<ResultadoCambioRoles>;
}
export interface PersistenciaConsultasUsuarios {
  consultarCatalogoRoles(): Promise<{rows: Record<string, unknown>[]}>;
  consultarCuentasOrganizacion(organizacionId: string): Promise<{rows: Record<string, unknown>[]}>;
}

export interface CasosUsoUsuarios {
  listarRolesDisponibles(): Promise<Record<string, unknown>[]>;
  listarCuentasOrganizacion(organizacionId: string): Promise<Record<string, unknown>[]>;
}
