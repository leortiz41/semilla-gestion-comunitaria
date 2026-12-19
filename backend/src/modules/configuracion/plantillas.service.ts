import {esTipoPlantilla,validarPlantilla,catalogoPlantillas,type TipoPlantilla,type PlantillaDocumental} from './plantillas.domain.js';
import type {VersionPlantilla} from './plantillas.repository.js';
export interface PersistenciaPlantillas{
 listar(org:string):Promise<VersionPlantilla[]>;
 historial(org:string,tipo:TipoPlantilla,antes:number):Promise<{versiones:VersionPlantilla[];hayMas:boolean}>;
 publicar(org:string,autor:string,tipo:TipoPlantilla,esperada:number,d:PlantillaDocumental):Promise<VersionPlantilla|null>;
}
export class ErrorPlantilla extends Error{constructor(public status:number,message:string){super(message);}}
export function crearServicioPlantillas(repo:PersistenciaPlantillas|null){
 function acceso(){if(!repo)throw new ErrorPlantilla(503,'Plantillas no disponibles.');return repo;}
 return {
 async listar(org:string){return {catalogo:catalogoPlantillas,plantillas:await acceso().listar(org)};},
 async evidenciaPublicada(org:string){const v=(await acceso().listar(org)).find(p=>p.tipo==='informe_evidencias');return {plantilla:v?{version:v.version,configuracion:v.configuracion}:null};},
 async fichaFamiliarPublicada(org:string){const v=(await acceso().listar(org)).find(p=>p.tipo==='expediente_familia');return {plantilla:v?{version:v.version,configuracion:v.configuracion}:null};},
 async historial(org:string,tipo:unknown,antes:unknown){
  if(!esTipoPlantilla(tipo)||typeof antes!=='string'||!/^\d{1,10}$/.test(antes)||Number(antes)<1||Number(antes)>2147483647)throw new ErrorPlantilla(400,'Filtros inválidos.');
  return acceso().historial(org,tipo,Number(antes));
 },
 async publicar(org:string,autor:string,tipo:unknown,entrada:unknown){
  if(!esTipoPlantilla(tipo)||!entrada||typeof entrada!=='object'||Array.isArray(entrada))throw new ErrorPlantilla(400,'Plantilla inválida.');
  const d=entrada as Record<string,unknown>;
  const version=d.versionEsperada;
  const configuracion=validarPlantilla(tipo,d.configuracion);
  if(Object.keys(d).length!==2||typeof version!=='number'||!Number.isInteger(version)||version<0||version>=2147483646||!configuracion)throw new ErrorPlantilla(400,'Configuración o versión inválida.');
  const nueva=await acceso().publicar(org,autor,tipo,version,configuracion);
  if(!nueva)throw new ErrorPlantilla(409,'La plantilla cambió o ya no está disponible. Recargá antes de publicar.');
  return nueva;
 }
 };
}
