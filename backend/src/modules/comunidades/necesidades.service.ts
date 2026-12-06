import { validarNecesidad, type DatosNecesidad } from './necesidades.domain.js';
import type { consultarNecesidadesEnRepositorio, insertarNecesidadEnRepositorio } from './necesidades.repository.js';

export interface RepositorioNecesidades {
 consultar(org:string,id:string):ReturnType<typeof consultarNecesidadesEnRepositorio>;
 insertar(org:string,id:string,usuario:string,datos:DatosNecesidad):ReturnType<typeof insertarNecesidadEnRepositorio>;
}
export function crearServicioNecesidades(repo:RepositorioNecesidades) {
 return {
  listarNecesidades:(org:string,id:string)=>repo.consultar(org,id),
  async registrarNecesidad(org:string,id:string,usuario:string,entrada:DatosNecesidad){
   return repo.insertar(org,id,usuario,validarNecesidad(entrada));
  },
 };
}
