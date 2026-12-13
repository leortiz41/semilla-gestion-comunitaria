import {databasePool} from '../../config/database.js';
import type {Pool} from 'pg';
import * as repo from './perfil.repository.js';
import {crearServicioPerfil} from './perfil.service.js';
import {crearControladoresPerfil} from './perfil.controller.js';
import type {DependenciasPerfil,PersistenciaPerfil} from './perfil.ports.js';

function operaciones(db:Pick<Pool,'query'>):PersistenciaPerfil{
 return {
  consultarPerfil:(...args)=>repo.consultarPerfil(db,...args),
  bloquearCuenta:(...args)=>repo.bloquearCuenta(db,...args),
  guardarPerfil:(...args)=>repo.guardarPerfil(db,...args),
  auditarPerfil:(...args)=>repo.auditarPerfil(db,...args),
 };
}
export function crearDependenciasPerfil(db:Pool):DependenciasPerfil{
 return {
  persistencia:operaciones(db),
  async transaccion<T>(fn:(repo:PersistenciaPerfil)=>Promise<T>):Promise<T>{
   const cliente=await db.connect();
   try{
    await cliente.query('BEGIN');
    const resultado=await fn(operaciones(cliente));
    await cliente.query('COMMIT');
    return resultado;
   }catch(error){await cliente.query('ROLLBACK');throw error;}finally{cliente.release();}
  },
 };
}
export function componerPerfil(db:Pool|null){
 return crearControladoresPerfil(crearServicioPerfil(db?crearDependenciasPerfil(db):null));
}
export const {consultar,actualizar}=componerPerfil(databasePool);
