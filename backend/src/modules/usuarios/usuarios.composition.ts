import { databasePool } from '../../config/database.js';
import { crearControladoresCredencialesCuentas } from './credenciales-cuentas.controller.js';
import {crearServicioCredencialesCuentas} from './credenciales-cuentas.service.js';
import {reemitirCredencialTemporalAdministrador} from '../../shared/credenciales/credenciales.service.js';
import { crearControladoresCuentas } from './cuentas.controller.js';
import {crearServicioCuentas} from './cuentas.service.js';
import {verificarAdministradorActual, insertarCuentaOrganizacion} from './cuentas.repository.js';
import { crearControladoresEdicionCuentas } from './edicion-cuentas.controller.js';
import {crearServicioEdicionCuentas} from './edicion-cuentas.service.js';
import {actualizarNombreCuenta, actualizarEmailCuenta} from './edicion-cuentas.repository.js';
import { crearControladoresRetiroCuentas } from './retiro-cuentas.controller.js';
import {crearServicioRetiroCuentas} from './retiro-cuentas.service.js';
import {retirarCuentaOrganizacion} from './retiro-cuentas.repository.js';
import { crearControladoresRoles } from './roles.controller.js';
import {crearServicioRolesUsuarios} from './roles.service.js';
import {actualizarRolesCuenta} from './roles.repository.js';
import { crearControladoresUsuarios } from './usuarios.controller.js';
import { crearServicioUsuarios } from './usuarios.service.js';
import { consultarCatalogoRoles, consultarCuentasOrganizacion } from './usuarios.repository.js';
import type { Pool } from 'pg';

export function componerServicioUsuarios(db: Pool) {
  return crearServicioUsuarios({
    consultarCatalogoRoles: () => consultarCatalogoRoles(db),
    consultarCuentasOrganizacion: (organizacionId) => consultarCuentasOrganizacion(db, organizacionId),
  });
}

export function componerServicioCuentas(db: Pool) {
  return crearServicioCuentas({
    verificarAdministradorActual: (usuarioId, organizacionId) => verificarAdministradorActual(db, usuarioId, organizacionId),
    insertarCuentaOrganizacion: (datos) => insertarCuentaOrganizacion(db, datos),
  });
}

export function componerServicioEdicionCuentas(db: Pool) {
  return crearServicioEdicionCuentas({
    actualizarNombreCuenta: (...args) => actualizarNombreCuenta(db, ...args),
    actualizarEmailCuenta: (...args) => actualizarEmailCuenta(db, ...args),
  });
}

export function componerServicioRetiroCuentas(db: Pool) {
  return crearServicioRetiroCuentas({
    retirarCuentaOrganizacion: (...args) => retirarCuentaOrganizacion(db, ...args),
  });
}

export function componerServicioRolesUsuarios(db: Pool) {
  return crearServicioRolesUsuarios({
    actualizarRolesCuenta: (...args) => actualizarRolesCuenta(db, ...args),
  });
}

export function componerServicioCredencialesCuentas(db: Pool) {
  return crearServicioCredencialesCuentas({
    verificarAdministradorActual: (usuarioId, organizacionId) => verificarAdministradorActual(db, usuarioId, organizacionId),
    reemitirCredencialTemporalAdministrador: entrada => reemitirCredencialTemporalAdministrador(entrada, db),
  });
}

const db=databasePool;
export const { reemitirCredencialCuenta } = crearControladoresCredencialesCuentas(db ? componerServicioCredencialesCuentas(db) : null);
export const { registrarCuentaOrganizacion } = crearControladoresCuentas(db ? componerServicioCuentas(db) : null);
export const { editarNombreCuenta, editarEmailCuenta } = crearControladoresEdicionCuentas(db ? componerServicioEdicionCuentas(db) : null);
export const { retirarCuentaUsuario } = crearControladoresRetiroCuentas(db ? componerServicioRetiroCuentas(db) : null);
export const { actualizarRolesUsuario } = crearControladoresRoles(db ? componerServicioRolesUsuarios(db) : null);
export const { obtenerRolesUsuarios, obtenerCuentasUsuarios } = crearControladoresUsuarios(db ? componerServicioUsuarios(db) : null);
