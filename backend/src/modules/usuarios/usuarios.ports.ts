// Contratos de casos de uso sin conexión de persistencia.
// El último parámetro de los servicios existentes es la conexión opcional.
type SinConexion<F> = F extends (...args:infer A)=>infer R ? Required<A> extends [...infer P,unknown] ? (...args:P)=>R : never : never;
export interface CasosUsoCredencialesCuentas {
  reemitirCredencialDeCuenta: SinConexion<typeof import('./credenciales-cuentas.service.js').reemitirCredencialDeCuenta>;
}
export interface CasosUsoCuentas {
  crearCuentaOrganizacion: SinConexion<typeof import('./cuentas.service.js').crearCuentaOrganizacion>;
}
export interface CasosUsoEdicionCuentas {
  cambiarEmailCuenta: SinConexion<typeof import('./edicion-cuentas.service.js').cambiarEmailCuenta>;
  cambiarNombreCuenta: SinConexion<typeof import('./edicion-cuentas.service.js').cambiarNombreCuenta>;
}
export interface CasosUsoRetiroCuentas {
  retirarCuenta: SinConexion<typeof import('./retiro-cuentas.service.js').retirarCuenta>;
}
export interface CasosUsoRoles {
  cambiarRolesUsuario: SinConexion<typeof import('./roles.service.js').cambiarRolesUsuario>;
}
export interface CasosUsoUsuarios {
  listarRolesDisponibles: SinConexion<typeof import('./usuarios.service.js').listarRolesDisponibles>;
  listarCuentasOrganizacion: SinConexion<typeof import('./usuarios.service.js').listarCuentasOrganizacion>;
}
