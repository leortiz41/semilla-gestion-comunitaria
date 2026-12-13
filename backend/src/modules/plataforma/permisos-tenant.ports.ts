export type ResultadoRestriccionUsuario =
  | 'NO_DISPONIBLE' | 'RETIRADA' | 'PROTEGIDA' | 'PERMISOS_INVALIDOS' | 'OK';
export type ResultadoRestriccionRol =
  | 'ORGANIZACION_INACTIVA' | 'ROL_INACTIVO' | 'PERMISOS_INVALIDOS' | 'OK';

export interface DatosRestriccionUsuario {
 organizacionId:string;usuarioId:string;permisos:string[];operadorId:string;
}
export interface DatosRestriccionRol {
 organizacionId:string;nombre:string;permisos:string[];operadorId:string;
}
export interface MatrizAccesosTenant {
 cuentas:Record<string,unknown>[];
 permisos:Record<string,unknown>[];
 roles:Record<string,unknown>[];
}
export interface PersistenciaPermisosTenant {
 consultarMatrizAccesos(organizacionId:string):Promise<MatrizAccesosTenant|null>;
 actualizarRestriccionesUsuario(datos:DatosRestriccionUsuario):Promise<ResultadoRestriccionUsuario>;
 actualizarRestriccionesRol(datos:DatosRestriccionRol):Promise<ResultadoRestriccionRol>;
}
