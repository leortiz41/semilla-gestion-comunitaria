import type {FotoPerfil} from './perfil.domain.js';
export interface PerfilPersistido {
 nombreVisible:string|null;
 nombreRegistro:string|null;
 fotoBase64:string|null;
 fotoTipo:string|null;
 email:string;
 organizacion:string;
 ultimoAcceso:unknown;
}
export interface PersistenciaPerfil {
 consultarPerfil(usuario:string,org:string):Promise<{rows:PerfilPersistido[]}>;
 bloquearCuenta(usuario:string,org:string):Promise<{rows:unknown[]}>;
 guardarPerfil(usuario:string,org:string,nombre:string,archivo:FotoPerfil|null):Promise<unknown>;
 auditarPerfil(usuario:string):Promise<unknown>;
}
export interface DependenciasPerfil {
 persistencia:PersistenciaPerfil;
 transaccion<T>(fn:(repo:PersistenciaPerfil)=>Promise<T>):Promise<T>;
}
