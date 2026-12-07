import {databasePool} from '../../config/database.js';
import type {Pool,PoolClient} from 'pg';
import * as repo from './contratos.repository.js';
import type {DependenciasContratos,TransaccionContratos} from './contratos.ports.js';
import {crearServicioContratos} from './contratos.service.js';
import {crearControladoresContratos} from './contratos.controller.js';

function operacionesTransaccionales(db:PoolClient):TransaccionContratos{
 return {
  crearPlantilla:(...args)=>repo.crearPlantilla(db,...args),
  editarPlantilla:(...args)=>repo.editarPlantilla(db,...args),
  crearDocumento:(...args)=>repo.crearDocumento(db,...args),
  editarDocumento:(...args)=>repo.editarDocumento(db,...args),
  proyecto:(...args)=>repo.proyecto(db,...args),
  proveedor:(...args)=>repo.proveedor(db,...args),
  trabajador:(...args)=>repo.trabajador(db,...args),
  plantilla:(...args)=>repo.plantilla(db,...args),
  versionInicial:(...args)=>repo.versionInicial(db,...args),
  guardarVersion:(...args)=>repo.guardarVersion(db,...args),
  auditar:(...args)=>repo.auditar(db,...args),
 };
}
export function crearDependenciasContratos(db:Pool):DependenciasContratos{
 return {
  consultas:{
   organizacion:(...args)=>repo.organizacion(db,...args),
   proyectos:(...args)=>repo.proyectos(db,...args),
   proveedores:(...args)=>repo.proveedores(db,...args),
   personal:(...args)=>repo.personal(db,...args),
   plantillas:(...args)=>repo.plantillas(db,...args),
   documentos:(...args)=>repo.documentos(db,...args),
  },
  async transaccion<T>(fn:(repo:TransaccionContratos)=>Promise<T>):Promise<T>{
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
export function componerContratos(db:Pool|null){
 return crearControladoresContratos(crearServicioContratos(db?crearDependenciasContratos(db):null));
}
export const controladoresContratos=componerContratos(databasePool);
