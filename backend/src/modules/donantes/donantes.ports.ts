import type {DatosBrigada} from './brigadas.domain.js';
export interface ContextoPortalDonante {usuarioId:string;organizacionId:string;puedeVerEvidencias:boolean}
export interface DatosFichaDonante {nombre:string;correo:string;telefono:string|null}
export interface CasosUsoAccesosDonantes {
 crearCuentaDonante(email:string,actor:string,org:string):Promise<unknown>;
 guardarAsignacionProyecto(proyecto:string,donante:string,org:string,asignado:boolean):Promise<unknown>;
 publicarEvidenciaDonante(proyecto:string,evidencia:string,org:string,compartida:boolean):Promise<unknown>;
 listarFichasDonantes(org:string):Promise<unknown>;
}
export interface CasosUsoAdministracionDonantes {
 listarAccesosDonantes(org:string):Promise<unknown>;
 crearFichaDonante(org:string,datos:DatosFichaDonante):Promise<unknown>;
 actualizarEstadoDonante(org:string,ficha:string,brigada:string|null,activo:boolean):Promise<unknown>;
}
export interface CasosUsoBrigadas {
 guardarBrigada(ficha:string,brigada:string|null,org:string,datos:DatosBrigada):Promise<unknown>;
}
export interface CasosUsoPortalDonantes {
 listarProyectosPortal(contexto:ContextoPortalDonante):Promise<unknown>;
 obtenerMapaPortal(proyecto:string,contexto:ContextoPortalDonante):Promise<unknown>;
 obtenerImpactoFamiliarPortal(proyecto:string,contexto:ContextoPortalDonante):Promise<unknown>;
}
