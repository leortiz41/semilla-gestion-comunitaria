import { databasePool } from '../../config/database.js';
import { crearControladoresCredencialesCuentas } from './credenciales-cuentas.controller.js';
import * as servicio0 from './credenciales-cuentas.service.js';
import { crearControladoresCuentas } from './cuentas.controller.js';
import {crearServicioCuentas} from './cuentas.service.js';
import {verificarAdministradorActual, insertarCuentaOrganizacion} from './cuentas.repository.js';
import { crearControladoresEdicionCuentas } from './edicion-cuentas.controller.js';
import * as servicio2 from './edicion-cuentas.service.js';
import { crearControladoresRetiroCuentas } from './retiro-cuentas.controller.js';
import * as servicio3 from './retiro-cuentas.service.js';
import { crearControladoresRoles } from './roles.controller.js';
import * as servicio4 from './roles.service.js';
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

const db=databasePool;
export const { reemitirCredencialCuenta } = crearControladoresCredencialesCuentas(db ? {
  reemitirCredencialDeCuenta: (...args) => servicio0.reemitirCredencialDeCuenta(...args, db),
} : null);
export const { registrarCuentaOrganizacion } = crearControladoresCuentas(db ? componerServicioCuentas(db) : null);
export const { editarNombreCuenta, editarEmailCuenta } = crearControladoresEdicionCuentas(db ? {
  cambiarEmailCuenta: (...args) => servicio2.cambiarEmailCuenta(...args, db),
  cambiarNombreCuenta: (...args) => servicio2.cambiarNombreCuenta(...args, db),
} : null);
export const { retirarCuentaUsuario } = crearControladoresRetiroCuentas(db ? {
  retirarCuenta: (...args) => servicio3.retirarCuenta(...args, db),
} : null);
export const { actualizarRolesUsuario } = crearControladoresRoles(db ? {
  cambiarRolesUsuario: (...args) => servicio4.cambiarRolesUsuario(...args, db),
} : null);
export const { obtenerRolesUsuarios, obtenerCuentasUsuarios } = crearControladoresUsuarios(db ? componerServicioUsuarios(db) : null);
