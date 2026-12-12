export interface ResultadoAccesos<Fila extends object> {
  rows:Fila[];
  rowCount:number|null;
}
export interface LecturasAccesos {
  consultarCuentas(args?:unknown[]): Promise<ResultadoAccesos<Record<string, unknown>>>;
  consultarPermisos(args?:unknown[]): Promise<ResultadoAccesos<Record<string, unknown>>>;
  consultarPerfiles(args?:unknown[]): Promise<ResultadoAccesos<Record<string, unknown>>>;
}
export interface OperacionesAccesos {
  bloquearOrganizacionCuenta(args?:unknown[]): Promise<ResultadoAccesos<Record<string, unknown>>>;
  verificarAdminCuenta(args?:unknown[]): Promise<ResultadoAccesos<Record<string, unknown>>>;
  bloquearUsuario(args?:unknown[]): Promise<ResultadoAccesos<Record<string, unknown>>>;
  rolesUsuario(args?:unknown[]): Promise<ResultadoAccesos<{nombre:string}>>;
  permisosBaseUsuario(args?:unknown[]): Promise<ResultadoAccesos<{id:string;codigo:string}>>;
  restriccionesUsuario(args?:unknown[]): Promise<ResultadoAccesos<{codigo:string}>>;
  eliminarRestriccionesUsuario(args?:unknown[]): Promise<ResultadoAccesos<Record<string, unknown>>>;
  insertarRestriccionUsuario(args?:unknown[]): Promise<ResultadoAccesos<Record<string, unknown>>>;
  auditarPermisosUsuario(args?:unknown[]): Promise<ResultadoAccesos<Record<string, unknown>>>;
  bloquearOrganizacionEstado(args?:unknown[]): Promise<ResultadoAccesos<Record<string, unknown>>>;
  verificarAdminEstado(args?:unknown[]): Promise<ResultadoAccesos<Record<string, unknown>>>;
  bloquearCuenta(args?:unknown[]): Promise<ResultadoAccesos<{id:string;activo:boolean}>>;
  consultarRetiro(args?:unknown[]): Promise<ResultadoAccesos<Record<string, unknown>>>;
  rolesCuenta(args?:unknown[]): Promise<ResultadoAccesos<{nombre:string}>>;
  contarOtrosAdministradores(args?:unknown[]): Promise<ResultadoAccesos<{total:number}>>;
  actualizarEstado(args?:unknown[]): Promise<ResultadoAccesos<Record<string, unknown>>>;
  revocarTokens(args?:unknown[]): Promise<ResultadoAccesos<Record<string, unknown>>>;
  auditarEstado(args?:unknown[]): Promise<ResultadoAccesos<Record<string, unknown>>>;
  bloquearOrganizacionRol(args?:unknown[]): Promise<ResultadoAccesos<Record<string, unknown>>>;
  verificarAdminRol(args?:unknown[]): Promise<ResultadoAccesos<Record<string, unknown>>>;
  consultarRol(args?:unknown[]): Promise<ResultadoAccesos<{id:string}>>;
  permisosBaseRol(args?:unknown[]): Promise<ResultadoAccesos<{id:string;codigo:string}>>;
  restriccionesRol(args?:unknown[]): Promise<ResultadoAccesos<{codigo:string}>>;
  eliminarRestriccionesRol(args?:unknown[]): Promise<ResultadoAccesos<Record<string, unknown>>>;
  insertarRestriccionRol(args?:unknown[]): Promise<ResultadoAccesos<Record<string, unknown>>>;
  auditarPermisosRol(args?:unknown[]): Promise<ResultadoAccesos<Record<string, unknown>>>;
}
export interface PersistenciaAccesos extends LecturasAccesos {
  transaccion<T>(fn:(operaciones:OperacionesAccesos)=>Promise<T>):Promise<T>;
}
