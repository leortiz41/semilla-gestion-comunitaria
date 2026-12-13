import type {DatosConfiguracion} from './configuracion.domain.js';
type Filas={rows:Record<string,unknown>[]};
export interface PersistenciaConfiguracion {
 consultarConfiguracion(org:string):Promise<Filas>;
 guardarConfiguracion(org:string,usuario:string,d:DatosConfiguracion,tipo:string|null,datos:string|null):Promise<Filas>;
 auditarConfiguracion(usuario:string,org:string,anterior:Record<string,unknown>,d:DatosConfiguracion):Promise<unknown>;
}
export interface DependenciasConfiguracion {
 persistencia:PersistenciaConfiguracion;
 transaccion<T>(fn:(repo:PersistenciaConfiguracion)=>Promise<T>):Promise<T>;
}
