import {databasePool} from '../../config/database.js';
import type {ZonaResumen,DatosZona} from './zonas.domain.js';
import * as repo from './zonas.repository.js';
export type {ZonaResumen} from './zonas.domain.js';
function obtenerPool(){if(!databasePool)throw new Error('La base de datos no está configurada.');return databasePool;}
export function listarZonas(organizacionId:string):Promise<ZonaResumen[]>{return repo.consultarZonas(obtenerPool(),organizacionId);}
export function crearZona(organizacionId:string,datos:DatosZona):Promise<ZonaResumen>{return repo.insertarZona(obtenerPool(),organizacionId,datos.nombre.trim(),datos.descripcion?.trim()||null);}
export function editarZona(organizacionId:string,zonaId:string,datos:DatosZona):Promise<ZonaResumen|null>{return repo.actualizarZona(obtenerPool(),organizacionId,zonaId,datos.nombre.trim(),datos.descripcion?.trim()||null);}
export function cambiarEstadoZona(organizacionId:string,zonaId:string,activo:boolean):Promise<ZonaResumen|null>{return repo.actualizarEstadoZona(obtenerPool(),organizacionId,zonaId,activo);}
