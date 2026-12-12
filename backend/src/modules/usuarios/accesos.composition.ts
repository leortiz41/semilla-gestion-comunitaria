import type {Pool,PoolClient} from 'pg';
import {databasePool} from '../../config/database.js';
import * as repo from './accesos.repository.js';
import type {PersistenciaAccesos,OperacionesAccesos} from './accesos.ports.js';
import {crearServicioAccesos} from './accesos.service.js';
import {crearControladoresAccesos} from './accesos.controller.js';

function operaciones(client:PoolClient):OperacionesAccesos {
 return {
  bloquearOrganizacionCuenta:async args=>{const r=await repo.bloquearOrganizacionCuenta(client,args);return {rows:r.rows as Record<string, unknown>[],rowCount:r.rowCount};},
  verificarAdminCuenta:async args=>{const r=await repo.verificarAdminCuenta(client,args);return {rows:r.rows as Record<string, unknown>[],rowCount:r.rowCount};},
  bloquearUsuario:async args=>{const r=await repo.bloquearUsuario(client,args);return {rows:r.rows as Record<string, unknown>[],rowCount:r.rowCount};},
  rolesUsuario:async args=>{const r=await repo.rolesUsuario(client,args);return {rows:r.rows as ({nombre:string})[],rowCount:r.rowCount};},
  permisosBaseUsuario:async args=>{const r=await repo.permisosBaseUsuario(client,args);return {rows:r.rows as ({id:string;codigo:string})[],rowCount:r.rowCount};},
  restriccionesUsuario:async args=>{const r=await repo.restriccionesUsuario(client,args);return {rows:r.rows as ({codigo:string})[],rowCount:r.rowCount};},
  eliminarRestriccionesUsuario:async args=>{const r=await repo.eliminarRestriccionesUsuario(client,args);return {rows:r.rows as Record<string, unknown>[],rowCount:r.rowCount};},
  insertarRestriccionUsuario:async args=>{const r=await repo.insertarRestriccionUsuario(client,args);return {rows:r.rows as Record<string, unknown>[],rowCount:r.rowCount};},
  auditarPermisosUsuario:async args=>{const r=await repo.auditarPermisosUsuario(client,args);return {rows:r.rows as Record<string, unknown>[],rowCount:r.rowCount};},
  bloquearOrganizacionEstado:async args=>{const r=await repo.bloquearOrganizacionEstado(client,args);return {rows:r.rows as Record<string, unknown>[],rowCount:r.rowCount};},
  verificarAdminEstado:async args=>{const r=await repo.verificarAdminEstado(client,args);return {rows:r.rows as Record<string, unknown>[],rowCount:r.rowCount};},
  bloquearCuenta:async args=>{const r=await repo.bloquearCuenta(client,args);return {rows:r.rows as ({id:string;activo:boolean})[],rowCount:r.rowCount};},
  consultarRetiro:async args=>{const r=await repo.consultarRetiro(client,args);return {rows:r.rows as Record<string, unknown>[],rowCount:r.rowCount};},
  rolesCuenta:async args=>{const r=await repo.rolesCuenta(client,args);return {rows:r.rows as ({nombre:string})[],rowCount:r.rowCount};},
  contarOtrosAdministradores:async args=>{const r=await repo.contarOtrosAdministradores(client,args);return {rows:r.rows as ({total:number})[],rowCount:r.rowCount};},
  actualizarEstado:async args=>{const r=await repo.actualizarEstado(client,args);return {rows:r.rows as Record<string, unknown>[],rowCount:r.rowCount};},
  revocarTokens:async args=>{const r=await repo.revocarTokens(client,args);return {rows:r.rows as Record<string, unknown>[],rowCount:r.rowCount};},
  auditarEstado:async args=>{const r=await repo.auditarEstado(client,args);return {rows:r.rows as Record<string, unknown>[],rowCount:r.rowCount};},
  bloquearOrganizacionRol:async args=>{const r=await repo.bloquearOrganizacionRol(client,args);return {rows:r.rows as Record<string, unknown>[],rowCount:r.rowCount};},
  verificarAdminRol:async args=>{const r=await repo.verificarAdminRol(client,args);return {rows:r.rows as Record<string, unknown>[],rowCount:r.rowCount};},
  consultarRol:async args=>{const r=await repo.consultarRol(client,args);return {rows:r.rows as ({id:string})[],rowCount:r.rowCount};},
  permisosBaseRol:async args=>{const r=await repo.permisosBaseRol(client,args);return {rows:r.rows as ({id:string;codigo:string})[],rowCount:r.rowCount};},
  restriccionesRol:async args=>{const r=await repo.restriccionesRol(client,args);return {rows:r.rows as ({codigo:string})[],rowCount:r.rowCount};},
  eliminarRestriccionesRol:async args=>{const r=await repo.eliminarRestriccionesRol(client,args);return {rows:r.rows as Record<string, unknown>[],rowCount:r.rowCount};},
  insertarRestriccionRol:async args=>{const r=await repo.insertarRestriccionRol(client,args);return {rows:r.rows as Record<string, unknown>[],rowCount:r.rowCount};},
  auditarPermisosRol:async args=>{const r=await repo.auditarPermisosRol(client,args);return {rows:r.rows as Record<string, unknown>[],rowCount:r.rowCount};},
 };
}
export function crearPersistenciaAccesos(db:Pool):PersistenciaAccesos {
 return {
  consultarCuentas:args=>repo.consultarCuentas(db,args),
  consultarPermisos:args=>repo.consultarPermisos(db,args),
  consultarPerfiles:args=>repo.consultarPerfiles(db,args),
  async transaccion<T>(fn:(ops:OperacionesAccesos)=>Promise<T>){
   const client=await db.connect();
   try{
    await client.query('BEGIN');
    const resultado=await fn(operaciones(client));
    await client.query('COMMIT');
    return resultado;
   }catch(error){await client.query('ROLLBACK');throw error;}
   finally{client.release();}
  },
 };
}
export function componerServicioAccesos(db:Pool|null){
 return crearServicioAccesos(db?crearPersistenciaAccesos(db):null);
}
export const {configuracion,permisosCuenta,estadoCuenta,permisosRol}=crearControladoresAccesos(componerServicioAccesos(databasePool));
