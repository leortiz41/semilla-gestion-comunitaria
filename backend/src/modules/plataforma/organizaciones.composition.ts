import {databasePool} from '../../config/database.js';
import type {Pool} from 'pg';
import {insertarOrganizacion,actualizarEstadoOrganizacion} from './organizaciones.repository.js';
import type {PersistenciaOrganizaciones} from './organizaciones.ports.js';
import {crearServicioOrganizaciones} from './organizaciones.service.js';
import {crearControladoresOrganizaciones} from './organizaciones.controller.js';
export function crearPersistenciaOrganizaciones(db:Pool):PersistenciaOrganizaciones{
 return {
  insertarOrganizacion:(...args)=>insertarOrganizacion(db,...args),
  actualizarEstadoOrganizacion:(...args)=>actualizarEstadoOrganizacion(db,...args),
 };
}
export function componerOrganizaciones(db:Pool|null){
 return crearControladoresOrganizaciones(crearServicioOrganizaciones(db?crearPersistenciaOrganizaciones(db):null));
}
export const {registrarOrganizacion,modificarEstadoOrganizacion}=componerOrganizaciones(databasePool);
