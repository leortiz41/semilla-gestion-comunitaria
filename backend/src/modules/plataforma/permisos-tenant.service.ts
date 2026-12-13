import type {PersistenciaPermisosTenant,DatosRestriccionUsuario,DatosRestriccionRol} from './permisos-tenant.ports.js';
export function crearServicioPermisosTenant(repo:PersistenciaPermisosTenant|null){
 function persistencia(){if(!repo)throw new Error('Gestión de plataforma no disponible.');return repo;}
 function obtenerMatrizTenant(organizacionId:string){return persistencia().consultarMatrizAccesos(organizacionId);}
 function guardarRestriccionesUsuario(datos:DatosRestriccionUsuario){return persistencia().actualizarRestriccionesUsuario(datos);}
 function guardarRestriccionesRol(datos:DatosRestriccionRol){return persistencia().actualizarRestriccionesRol(datos);}
 return {obtenerMatrizTenant,guardarRestriccionesUsuario,guardarRestriccionesRol};
}
