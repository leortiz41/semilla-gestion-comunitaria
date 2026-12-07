import {databasePool} from '../../config/database.js';
import type {Pool} from 'pg';
import {cambiarRolesDesdePlataforma} from './roles-cuentas.repository.js';
import type {PersistenciaRolesCuentas} from './roles-cuentas.ports.js';
import {crearServicioRolesCuentasPlataforma} from './roles-cuentas.service.js';
import {crearControladoresRolesCuentasPlataforma} from './roles-cuentas.controller.js';
export function crearPersistenciaRolesCuentas(db:Pool):PersistenciaRolesCuentas{
 return {cambiarRolesDesdePlataforma:(datos)=>cambiarRolesDesdePlataforma(db,datos)};
}
export function componerRolesCuentasPlataforma(db:Pool|null){
 return crearControladoresRolesCuentasPlataforma(crearServicioRolesCuentasPlataforma(db?crearPersistenciaRolesCuentas(db):null));
}
export const {modificarRolesCuentaPlataforma}=componerRolesCuentasPlataforma(databasePool);
