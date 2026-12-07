export interface NuevaOrganizacion {
 nombre:string;
 slug:string;
 emailContacto:string|null;
}
export type ResultadoEstadoOrganizacion =
 | {estado:'NO_ENCONTRADA'}
 | {estado:'ORGANIZACION_GLOBAL_PROTEGIDA'}
 | {estado:'ACTUALIZADA';id:string;activo:boolean};
export interface OrganizacionCreada {
 id:string;
 nombre:string;
 slug:string;
 activo:boolean;
 emailContacto:string|null;
}
export interface PersistenciaOrganizaciones {
 insertarOrganizacion(datos:NuevaOrganizacion,administradorId:string):Promise<OrganizacionCreada>;
 actualizarEstadoOrganizacion(organizacionId:string,activo:boolean,administradorId:string):Promise<ResultadoEstadoOrganizacion>;
}
