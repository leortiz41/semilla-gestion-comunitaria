import type {DatosFamilia,DatosReferente,FiltrosFamilia,TipoReferente} from './familias.domain.js';
export interface CasosIdentificacionFamilia {
 buscar(org:string,filtros:FiltrosFamilia):Promise<unknown>;
 registrar(datos:DatosFamilia,referente:DatosReferente,org:string):Promise<{id:unknown}|null>;
 asignar(familia:string,miembro:string,tipo:TipoReferente,org:string,actor:string):Promise<boolean>;
}
export function crearServicioIdentificacionFamilia(repo:CasosIdentificacionFamilia):CasosIdentificacionFamilia {
 return {buscar:(org,f)=>repo.buscar(org,f),registrar:(d,r,org)=>repo.registrar(d,r,org),asignar:(f,m,t,org,a)=>repo.asignar(f,m,t,org,a)};
}
