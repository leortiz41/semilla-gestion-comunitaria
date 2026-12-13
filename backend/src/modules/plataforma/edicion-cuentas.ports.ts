export type ResultadoOperacionCuenta =
 | 'NO_DISPONIBLE' | 'PROTEGIDA' | 'RETIRADA' | 'ULTIMO_ADMINISTRADOR' | 'OK';
export type ContextoEdicionCuenta = {organizacionId:string;usuarioId:string;operadorId:string};
export interface PersistenciaEdicionCuentas {
 editarNombreDesdePlataforma(datos:ContextoEdicionCuenta & {nombreVisible:string}):Promise<ResultadoOperacionCuenta>;
 editarEmailDesdePlataforma(datos:ContextoEdicionCuenta & {email:string}):Promise<ResultadoOperacionCuenta>;
 retirarCuentaDesdePlataforma(datos:ContextoEdicionCuenta):Promise<ResultadoOperacionCuenta>;
}
