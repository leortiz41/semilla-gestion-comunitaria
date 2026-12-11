import {databasePool} from '../../config/database.js';
import type {Pool} from 'pg';
import {reemitirCredencialTemporalAdministrador} from '../../shared/credenciales/credenciales.service.js';
import type {EmisionCredencialesPlataforma} from './credenciales-cuentas.ports.js';
import {crearServicioCredencialesCuentasPlataforma} from './credenciales-cuentas.service.js';
import {crearControladoresCredencialesCuentasPlataforma} from './credenciales-cuentas.controller.js';

export function crearEmisionCredencialesPlataforma(db: Pool): EmisionCredencialesPlataforma {
  return {reemitirCredencialTemporalAdministrador: entrada => reemitirCredencialTemporalAdministrador(entrada, db)};
}

export function componerCredencialesCuentasPlataforma(db: Pool | null) {
  return crearControladoresCredencialesCuentasPlataforma(
    crearServicioCredencialesCuentasPlataforma(db ? crearEmisionCredencialesPlataforma(db) : null),
  );
}

export const {reemitirCredencialCuentaPlataforma}=componerCredencialesCuentasPlataforma(databasePool);
