import type {CasosUsoAsignacionesFamilia} from './familias.ports.js';

export interface RepositorioAsignacionesFamilia {
 consultarBrigadas:CasosUsoAsignacionesFamilia['listarBrigadasElegibles'];
 persistirAsignacion:CasosUsoAsignacionesFamilia['asignarBrigadaFamiliar'];
}
export function crearServicioAsignacionesFamilia(repo:RepositorioAsignacionesFamilia):CasosUsoAsignacionesFamilia {
 return {
  listarBrigadasElegibles:(familia,perfil,org)=>repo.consultarBrigadas(familia,perfil,org),
  asignarBrigadaFamiliar:(familia,perfil,brigada,usuario,org)=>repo.persistirAsignacion(familia,perfil,brigada,usuario,org),
 };
}
