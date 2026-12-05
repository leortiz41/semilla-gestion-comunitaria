import type {DatosFamilia} from './familias.domain.js';

export type ResultadoAsignacionFamiliar =
 | {estado:'PERFIL_NO_DISPONIBLE'}
 | {estado:'BRIGADA_NO_ELEGIBLE'}
 | {estado:'ASIGNADO';perfilId:string;brigadaId:string|null};

export interface CasosUsoAsignacionesFamilia {
 listarBrigadasElegibles(familiaId:string,perfilId:string,org:string):Promise<unknown[]>;
 asignarBrigadaFamiliar(familiaId:string,perfilId:string,brigadaId:string|null,actor:string,org:string):Promise<ResultadoAsignacionFamiliar>;
}

export interface CasosUsoFamilias {
 listarComunidadesFamilia(org:string):Promise<unknown[]>;
 listarFamilias(org:string):Promise<unknown[]>;
 obtenerFamilia(familiaId:string,org:string):Promise<unknown>;
 crearFamilia(datos:DatosFamilia,org:string):Promise<{id:unknown}|null>;
 actualizarFamilia(familiaId:string,datos:DatosFamilia,activo:boolean,org:string):Promise<boolean>;
}

type Filas={rows:unknown[]};
export interface CasosUsoPerfilesFamilia {
 consultarProyectosDePerfiles(parametros:unknown[]):Promise<Filas>;
 consultarPerfilesFamiliares(parametros:unknown[]):Promise<Filas>;
 persistirEvaluacionFamiliar(parametros:unknown[]):Promise<Filas>;
 persistirRevisionFamiliar(parametros:unknown[]):Promise<Filas>;
}
