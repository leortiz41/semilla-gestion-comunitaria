import {databasePool} from '../../config/database.js';
import type {Pool} from 'pg';
import {firmarObjetoR2,r2Disponible} from '../../infrastructure/storage/r2-evidencias.service.js';
import * as repo from './mapa-impacto.repository.js';
import type {PersistenciaMapaImpacto,AlmacenamientoMapaImpacto} from './mapa-impacto.ports.js';
import {crearServicioMapaImpacto} from './mapa-impacto.service.js';
import {crearControladoresMapaImpacto} from './mapa-impacto.controller.js';

export function crearPersistenciaMapaImpacto(db:Pick<Pool,'query'>):PersistenciaMapaImpacto{
 return {
  listarProyectos:(...args)=>repo.listarProyectos(db,...args),
  consultarProyecto:(...args)=>repo.consultarProyecto(db,...args),
  consultarActividades:(...args)=>repo.consultarActividades(db,...args),
  consultarAvances:(...args)=>repo.consultarAvances(db,...args),
  consultarEvidencias:(...args)=>repo.consultarEvidencias(db,...args),
  consultarFoto:(...args)=>repo.consultarFoto(db,...args),
  proyectoDeOrganizacion:(...args)=>repo.proyectoDeOrganizacion(db,...args),
  leerPreferencias:(...args)=>repo.leerPreferencias(db,...args),
  guardarPreferencias:(...args)=>repo.guardarPreferencias(db,...args),
 };
}
export const almacenamientoMapaImpacto:AlmacenamientoMapaImpacto={
 disponible:r2Disponible,
 firmarLectura:(clave,segundos)=>firmarObjetoR2(clave,'GET',undefined,segundos),
};
export function componerMapaImpacto(db:Pool|null,almacenamiento:AlmacenamientoMapaImpacto=almacenamientoMapaImpacto){
 return crearControladoresMapaImpacto(crearServicioMapaImpacto(db?{persistencia:crearPersistenciaMapaImpacto(db),almacenamiento}:null));
}
export const {listar,detalle,enlace,leer,guardar}=componerMapaImpacto(databasePool);
