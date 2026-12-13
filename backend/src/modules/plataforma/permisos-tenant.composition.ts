import {databasePool} from '../../config/database.js';
import type {Pool} from 'pg';
import * as repo from './permisos-tenant.repository.js';
import type {PersistenciaPermisosTenant} from './permisos-tenant.ports.js';
import {crearServicioPermisosTenant} from './permisos-tenant.service.js';
import {crearControladoresPermisosTenant} from './permisos-tenant.controller.js';
export function crearPersistenciaPermisosTenant(db:Pool):PersistenciaPermisosTenant{
 return {
  consultarMatrizAccesos:(org)=>repo.consultarMatrizAccesos(db,org),
  actualizarRestriccionesUsuario:(datos)=>repo.actualizarRestriccionesUsuario(db,datos),
  actualizarRestriccionesRol:(datos)=>repo.actualizarRestriccionesRol(db,datos),
 };
}
export function componerPermisosTenant(db:Pool|null){
 return crearControladoresPermisosTenant(crearServicioPermisosTenant(db?crearPersistenciaPermisosTenant(db):null));
}
export const {consultarAccesosTenant,actualizarPermisosCuentaTenant,actualizarPermisosRolTenant}=componerPermisosTenant(databasePool);
