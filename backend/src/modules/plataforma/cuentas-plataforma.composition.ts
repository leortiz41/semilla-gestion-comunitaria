import {databasePool} from '../../config/database.js';
import type {Pool} from 'pg';
import * as repo from './cuentas-plataforma.repository.js';
import type {DependenciasCuentasPlataforma} from './cuentas-plataforma.ports.js';
import {crearServicioCuentasPlataforma} from './cuentas-plataforma.service.js';
import {crearControladoresCuentasPlataforma} from './cuentas-plataforma.controller.js';
export function crearDependenciasCuentasPlataforma(db:Pool):DependenciasCuentasPlataforma{
 return {
  consultarCuentasPlataforma:(...args)=>repo.consultarCuentasPlataforma(db,...args),
  insertarCuentaPlataforma:(...args)=>repo.insertarCuentaPlataforma(db,...args),
  ejecutarCambioEstadoCuentaTransaccional:(...args)=>repo.ejecutarCambioEstadoCuentaTransaccional(db,...args),
 };
}
export function crearServicioCuentasPlataformaConPool(db:Pool|null){
 return crearServicioCuentasPlataforma(db?crearDependenciasCuentasPlataforma(db):null);
}
export const {obtenerCuentasPlataforma,registrarCuentaPlataforma,modificarEstadoCuentaPlataforma}=crearControladoresCuentasPlataforma(crearServicioCuentasPlataformaConPool(databasePool));
