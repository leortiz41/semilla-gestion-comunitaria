import {databasePool} from '../../config/database.js';
import type {Pool} from 'pg';
import {crearServicioIntegrantes} from './integrantes-familia.service.js';
import {crearControladoresIntegrantes} from './integrantes-familia.controller.js';
import type {DependenciasIntegrantes, TransaccionIntegrantes} from './integrantes-familia.ports.js';
import * as repo from './integrantes-familia.repository.js';

function operacionesTransaccionales(db:Pick<Pool,'query'>):TransaccionIntegrantes {
 return {
  bloquearFamilia:(...args)=>repo.bloquearFamilia(db,...args),
  validarParentesco:(...args)=>repo.validarParentesco(db,...args),
  validarGrado:(...args)=>repo.validarGrado(db,...args),
  insertarPersona:(...args)=>repo.insertarPersona(db,...args),
  quitarJefatura:(...args)=>repo.quitarJefatura(db,...args),
  insertarMiembro:(...args)=>repo.insertarMiembro(db,...args),
  bloquearMiembro:(...args)=>repo.bloquearMiembro(db,...args),
  validarParentescoEdicion:(...args)=>repo.validarParentescoEdicion(db,...args),
  validarGradoEdicion:(...args)=>repo.validarGradoEdicion(db,...args),
  actualizarPersona:(...args)=>repo.actualizarPersona(db,...args),
  quitarJefaturaEdicion:(...args)=>repo.quitarJefaturaEdicion(db,...args),
  actualizarMiembro:(...args)=>repo.actualizarMiembro(db,...args),
 };
}

export function crearDependenciasIntegrantes(db:Pool):DependenciasIntegrantes {
 return {
  persistencia:{
   consultarIntegrantes:(...args)=>repo.consultarIntegrantes(db,...args),
   consultarParentescos:(...args)=>repo.consultarParentescos(db,...args),
   consultarGrados:(...args)=>repo.consultarGrados(db,...args),
   insertarGrado:(...args)=>repo.insertarGrado(db,...args),
   registrarSalida:(...args)=>repo.registrarSalida(db,...args),
  },
  async transaccion<T>(fn:(repo:TransaccionIntegrantes)=>Promise<T>):Promise<T>{
   const cliente=await db.connect();
   try{
    await cliente.query('BEGIN');
    const resultado=await fn(operacionesTransaccionales(cliente));
    await cliente.query('COMMIT');
    return resultado;
   }catch(error){
    await cliente.query('ROLLBACK');
    throw error;
   }finally{cliente.release();}
  },
 };
}

export function componerIntegrantes(db:Pool|null){
 return crearControladoresIntegrantes(crearServicioIntegrantes(db?crearDependenciasIntegrantes(db):null));
}
export const controladoresIntegrantes=componerIntegrantes(databasePool);
