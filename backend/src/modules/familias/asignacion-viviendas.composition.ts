import {databasePool} from '../../config/database.js';
import type {Pool} from 'pg';
import {crearServicioAsignacionViviendas} from './asignacion-viviendas.service.js';
import {crearControladoresAsignacionViviendas} from './asignacion-viviendas.controller.js';
import type {DependenciasViviendas,TransaccionViviendas} from './asignacion-viviendas.ports.js';
import * as repo from './asignacion-viviendas.repository.js';
function operacionesTransaccionales(db:Pick<Pool,'query'>):TransaccionViviendas{
 return {
  bloquearFamilia:(...args)=>repo.bloquearFamilia(db,...args),
  bloquearBrigada:(...args)=>repo.bloquearBrigada(db,...args),
  consultarCuenta:(...args)=>repo.consultarCuenta(db,...args),
  crearProyecto:(...args)=>repo.crearProyecto(db,...args),
  bloquearProyecto:(...args)=>repo.bloquearProyecto(db,...args),
  crearPerfil:(...args)=>repo.crearPerfil(db,...args),
  vincularBrigada:(...args)=>repo.vincularBrigada(db,...args),
  vincularDonante:(...args)=>repo.vincularDonante(db,...args),
  asignarBrigada:(...args)=>repo.asignarBrigada(db,...args),
  vincularCuenta:(...args)=>repo.vincularCuenta(db,...args),
  sincronizarAccesos:(...args)=>repo.sincronizarAccesos(db,...args),
  auditar:(...args)=>repo.auditar(db,...args),
 };
}
export function crearDependenciasViviendas(db:Pool):DependenciasViviendas{
 return {
  consultas:{
   familias:(...args)=>repo.familias(db,...args),
   brigadas:(...args)=>repo.brigadas(db,...args),
   proyectos:(...args)=>repo.proyectos(db,...args),
   cuentas:(...args)=>repo.cuentas(db,...args),
  },
  async transaccion<T>(fn:(repo:TransaccionViviendas)=>Promise<T>):Promise<T>{
   const cliente=await db.connect();
   try{
    await cliente.query('BEGIN');
    const resultado=await fn(operacionesTransaccionales(cliente));
    await cliente.query('COMMIT');
    return resultado;
   }catch(error){await cliente.query('ROLLBACK');throw error;}finally{cliente.release();}
  },
 };
}
export function componerAsignacionViviendas(db:Pool|null){
 return crearControladoresAsignacionViviendas(crearServicioAsignacionViviendas(db?crearDependenciasViviendas(db):null));
}
export const {opciones,asignar}=componerAsignacionViviendas(databasePool);
