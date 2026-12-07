import type {DependenciasMapaImpacto} from './mapa-impacto.ports.js';
export function crearServicioMapaImpacto(deps:DependenciasMapaImpacto|null){
function dependencias(){if(!deps)throw new Error('Base de datos no disponible');return deps;}
async function listarProyectos(org:string){return (await dependencias().persistencia.listarProyectos(org)).rows;}
async function obtenerMapa(proyectoId:string,org:string){
 const {persistencia:repo,almacenamiento}=dependencias(),{rows:proyectos}=await repo.consultarProyecto(proyectoId,org);
 if(!proyectos.length)return null;
 const [actividades,avances,evidencias]=await Promise.all([repo.consultarActividades(proyectoId),repo.consultarAvances(proyectoId),repo.consultarEvidencias(proyectoId)]);
const fotos = await Promise.all(evidencias.rows.map(async (foto) => ({
      id: foto.id, avanceId: foto.avanceId, titulo: foto.titulo,
      descripcion: foto.descripcion, tipoMime: foto.tipoMime,
      url: typeof foto.archivoUrl === 'string' && foto.archivoUrl.startsWith('r2:') && almacenamiento.disponible()
        ? await almacenamiento.firmarLectura(foto.archivoUrl.slice(3),3600)
        : typeof foto.archivoUrl === 'string' && foto.archivoUrl.startsWith('https://')
          ? foto.archivoUrl : null,
    })));
 return {proyecto:proyectos[0],actividades:actividades.rows,avances:avances.rows,evidencias:fotos};
}
async function obtenerEnlace(proyectoId:string,evidenciaId:string,org:string){
 const {persistencia:repo,almacenamiento}=dependencias();
 const {rows}=await repo.consultarFoto(evidenciaId,proyectoId,org);
 if(!rows.length)return {estado:'no_encontrada'} as const;
 const archivoUrl=rows[0].archivoUrl;
 if(archivoUrl.startsWith('r2:')){
 if(!almacenamiento.disponible())return {estado:'no_configurado'} as const;
 return {estado:'ok',url:await almacenamiento.firmarLectura(archivoUrl.slice(3),3600)} as const;
 }
 if(archivoUrl.startsWith('https://'))return {estado:'ok',url:archivoUrl} as const;
 return {estado:'sin_ubicacion'} as const;
}
async function leerPreferencias(usuario:string,org:string,proyectoId:string){
 const repo=dependencias().persistencia;if(!(await repo.proyectoDeOrganizacion(proyectoId,org)).rowCount)return null;
 const {rows}=await repo.leerPreferencias(usuario,org,proyectoId);return {configuracion:rows[0]?.configuracion??null};
}
async function guardarPreferencias(usuario:string,org:string,proyectoId:string,tipo:string,valor:unknown){
 const repo=dependencias().persistencia;if(!(await repo.proyectoDeOrganizacion(proyectoId,org)).rowCount)return 'no_encontrado';
 return (await repo.guardarPreferencias(usuario,org,proyectoId,tipo,valor)).rowCount?'ok':'no_autorizado';
}

return {listarProyectos,obtenerMapa,obtenerEnlace,leerPreferencias,guardarPreferencias};
}
