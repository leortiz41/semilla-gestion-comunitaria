import type { ExpedienteComunidad } from '../../domain/expediente.js';
import type { guardarExpedienteEnRepositorio, obtenerExpedienteEnRepositorio } from './expedientes.repository.js';

export type EdicionExpediente = { comunidadId: string; diagnosticoAnteriorId: string | null };
export interface RepositorioExpedientes {
 guardar(org:string,usuario:string,datos:ExpedienteComunidad,edicion?:EdicionExpediente):ReturnType<typeof guardarExpedienteEnRepositorio>;
 obtener(org:string,id:string):ReturnType<typeof obtenerExpedienteEnRepositorio>;
}
export function crearServicioExpedientes(repo:RepositorioExpedientes) {
 return {
  guardarExpediente:(org:string,usuario:string,datos:ExpedienteComunidad,edicion?:EdicionExpediente)=>repo.guardar(org,usuario,datos,edicion),
  obtenerExpediente:(org:string,id:string)=>repo.obtener(org,id),
 };
}
