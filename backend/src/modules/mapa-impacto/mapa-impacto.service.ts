import {databasePool} from '../../config/database.js';
import {firmarObjetoR2,r2Disponible} from '../../infrastructure/storage/r2-evidencias.service.js';
import * as repo from './mapa-impacto.repository.js';
function pool(){if(!databasePool)throw new Error('Base de datos no disponible');return databasePool;}
export async function listarProyectos(org:string){return (await repo.listarProyectos(pool(),org)).rows;}
export async function obtenerMapa(proyectoId:string,org:string){
 const db=pool(),{rows:proyectos}=await repo.consultarProyecto(db,proyectoId,org);
 if(!proyectos.length)return null;
 const [actividades,avances,evidencias]=await Promise.all([repo.consultarActividades(db,proyectoId),repo.consultarAvances(db,proyectoId),repo.consultarEvidencias(db,proyectoId)]);
const fotos = await Promise.all(evidencias.rows.map(async (foto) => ({
      id: foto.id, avanceId: foto.avanceId, titulo: foto.titulo,
      descripcion: foto.descripcion, tipoMime: foto.tipoMime,
      url: typeof foto.archivoUrl === 'string' && foto.archivoUrl.startsWith('r2:') && r2Disponible()
        ? await firmarObjetoR2(foto.archivoUrl.slice(3), 'GET', undefined, 3600)
        : typeof foto.archivoUrl === 'string' && foto.archivoUrl.startsWith('https://')
          ? foto.archivoUrl : null,
    })));
 return {proyecto:proyectos[0],actividades:actividades.rows,avances:avances.rows,evidencias:fotos};
}
export async function obtenerEnlace(proyectoId:string,evidenciaId:string,org:string){
 const {rows}=await repo.consultarFoto(pool(),evidenciaId,proyectoId,org);
 if(!rows.length)return {estado:'no_encontrada'} as const;
 const archivoUrl=rows[0].archivoUrl;
 if(archivoUrl.startsWith('r2:')){
 if(!r2Disponible())return {estado:'no_configurado'} as const;
 return {estado:'ok',url:await firmarObjetoR2(archivoUrl.slice(3),'GET',undefined,3600)} as const;
 }
 if(archivoUrl.startsWith('https://'))return {estado:'ok',url:archivoUrl} as const;
 return {estado:'sin_ubicacion'} as const;
}
export async function leerPreferencias(usuario:string,org:string,proyectoId:string){
 const db=pool();if(!(await repo.proyectoDeOrganizacion(db,proyectoId,org)).rowCount)return null;
 const {rows}=await repo.leerPreferencias(db,usuario,org,proyectoId);return {configuracion:rows[0]?.configuracion??null};
}
export async function guardarPreferencias(usuario:string,org:string,proyectoId:string,tipo:string,valor:unknown){
 const db=pool();if(!(await repo.proyectoDeOrganizacion(db,proyectoId,org)).rowCount)return 'no_encontrado';
 return (await repo.guardarPreferencias(db,usuario,org,proyectoId,tipo,valor)).rowCount?'ok':'no_autorizado';
}
