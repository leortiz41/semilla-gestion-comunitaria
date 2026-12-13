import type {CasosUsoFamilias} from './familias.ports.js';

export interface RepositorioFamilias {
 consultarComunidades:CasosUsoFamilias['listarComunidadesFamilia'];
 consultarFamilias:CasosUsoFamilias['listarFamilias'];
 consultarFamilia:CasosUsoFamilias['obtenerFamilia'];
 insertarFamilia:CasosUsoFamilias['crearFamilia'];
 editarFamilia:CasosUsoFamilias['actualizarFamilia'];
}
export function crearServicioFamilias(repo:RepositorioFamilias):CasosUsoFamilias {
 return {
  listarComunidadesFamilia:(org)=>repo.consultarComunidades(org),
  listarFamilias:(org)=>repo.consultarFamilias(org),
  obtenerFamilia:(id,org)=>repo.consultarFamilia(id,org),
  crearFamilia:(datos,org)=>repo.insertarFamilia(datos,org),
  actualizarFamilia:(id,datos,activo,org)=>repo.editarFamilia(id,datos,activo,org),
 };
}

export type CambiarEstadoFamilia=(id:string,activo:boolean,actor:string,org:string)=>Promise<boolean>;
export function crearServicioEstadoFamilia(persistir:CambiarEstadoFamilia):CambiarEstadoFamilia {
 return (id,activo,actor,org)=>persistir(id,activo,actor,org);
}
