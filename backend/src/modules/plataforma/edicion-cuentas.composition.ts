import {databasePool} from '../../config/database.js';
import type {Pool} from 'pg';
import * as repo from './edicion-cuentas.repository.js';
import type {PersistenciaEdicionCuentas} from './edicion-cuentas.ports.js';
import {crearServicioEdicionCuentasPlataforma} from './edicion-cuentas.service.js';
import {crearControladoresEdicionCuentasPlataforma} from './edicion-cuentas.controller.js';
export function crearPersistenciaEdicionCuentas(db:Pool):PersistenciaEdicionCuentas{
 return {
  editarNombreDesdePlataforma:(datos)=>repo.editarNombreDesdePlataforma(db,datos),
  editarEmailDesdePlataforma:(datos)=>repo.editarEmailDesdePlataforma(db,datos),
  retirarCuentaDesdePlataforma:(datos)=>repo.retirarCuentaDesdePlataforma(db,datos),
 };
}
export function componerEdicionCuentasPlataforma(db:Pool|null){
 return crearControladoresEdicionCuentasPlataforma(crearServicioEdicionCuentasPlataforma(db?crearPersistenciaEdicionCuentas(db):null));
}
export const {editarNombreCuentaPlataforma,editarEmailCuentaPlataforma,retirarCuentaPlataformaController}=componerEdicionCuentasPlataforma(databasePool);
