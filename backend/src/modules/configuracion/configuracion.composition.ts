import {databasePool} from '../../config/database.js';
import type {Pool} from 'pg';
import * as repo from './configuracion.repository.js';
import {crearServicioConfiguracion} from './configuracion.service.js';
import {crearControladoresConfiguracion} from './configuracion.controller.js';
import type {DependenciasConfiguracion,PersistenciaConfiguracion} from './configuracion.ports.js';

function operaciones(db:Pick<Pool,'query'>):PersistenciaConfiguracion{
 return {
  consultarConfiguracion:(...args)=>repo.consultarConfiguracion(db,...args),
  guardarConfiguracion:(...args)=>repo.guardarConfiguracion(db,...args),
  auditarConfiguracion:(...args)=>repo.auditarConfiguracion(db,...args),
 };
}
export function crearDependenciasConfiguracion(db:Pool):DependenciasConfiguracion{
 return {
  persistencia:operaciones(db),
  async transaccion<T>(fn:(repo:PersistenciaConfiguracion)=>Promise<T>):Promise<T>{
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
export function componerConfiguracion(db:Pool|null){
 return crearControladoresConfiguracion(crearServicioConfiguracion(db?crearDependenciasConfiguracion(db):null));
}
export const {consultar,actualizar}=componerConfiguracion(databasePool);
