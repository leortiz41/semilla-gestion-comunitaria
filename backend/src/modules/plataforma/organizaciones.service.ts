import type {NuevaOrganizacion,PersistenciaOrganizaciones} from './organizaciones.ports.js';
export function crearServicioOrganizaciones(repo:PersistenciaOrganizaciones|null){
 function persistencia(){if(!repo)throw new Error('Gestión de plataforma no disponible.');return repo;}
 function crearOrganizacion(datos:NuevaOrganizacion,administradorId:string){
  return persistencia().insertarOrganizacion(datos,administradorId);
 }
 function cambiarEstadoOrganizacion(organizacionId:string,activo:boolean,administradorId:string){
  return persistencia().actualizarEstadoOrganizacion(organizacionId,activo,administradorId);
 }
 return {crearOrganizacion,cambiarEstadoOrganizacion};
}
