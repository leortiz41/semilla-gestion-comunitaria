export type ResultadoEstadoCuenta =
  | { estado: 'NO_ENCONTRADA' }
  | { estado: 'RETIRADA' }
  | { estado: 'PROTEGIDA' }
  | { estado: 'ULTIMO_ADMINISTRADOR' }
  | { estado: 'ACTUALIZADA'; id: string; activo: boolean };

export type ResultadoAltaCuenta =
  | { estado: 'ORGANIZACION_INACTIVA' }
  | { estado: 'ROLES_NO_DISPONIBLES' }
  | { estado: 'CREADA'; cuenta: Record<string, unknown> };

export interface PersistenciaEstadoCuenta {
  obtenerCuentaBloqueada(organizacionId: string, usuarioId: string): Promise<{activoAnterior: boolean} | null>;
  fueRetirada(usuarioId: string): Promise<boolean>;
  esCuentaGlobal(usuarioId: string): Promise<boolean>;
  tieneRolAdministradorActivo(usuarioId: string): Promise<boolean>;
  contarOtrosAdministradoresActivos(organizacionId: string, usuarioId: string): Promise<number>;
  guardarCambio(datos: {
    organizacionId: string; usuarioId: string; operadorId: string;
    activoAnterior: boolean; activoSolicitado: boolean;
  }): Promise<void>;
}

export interface DependenciasCuentasPlataforma {
 consultarCuentasPlataforma(organizacionId:string):Promise<Record<string,unknown>[]|null>;
 insertarCuentaPlataforma(datos:{organizacionId:string;email:string;nombreVisible:string;roles:string[];hash:string;operadorId:string}):Promise<ResultadoAltaCuenta>;
 ejecutarCambioEstadoCuentaTransaccional(casoDeUso:(persistencia:PersistenciaEstadoCuenta)=>Promise<ResultadoEstadoCuenta>):Promise<ResultadoEstadoCuenta>;
}
