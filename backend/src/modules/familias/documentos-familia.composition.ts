import {databasePool} from '../../config/database.js';
import type {Pool} from 'pg';
import {firmarObjetoR2,r2Disponible} from '../../infrastructure/storage/r2-evidencias.service.js';
import * as repo from './documentos-familia.repository.js';
import {crearServicioDocumentosFamilia} from './documentos-familia.service.js';
import {crearControladoresDocumentosFamilia} from './documentos-familia.controller.js';
import type {DependenciasDocumentosFamilia} from './documentos-familia.ports.js';

export function crearDependenciasDocumentosFamilia(db:Pool|null,storage={disponible:r2Disponible,firmar:(clave:string,segundos:number)=>firmarObjetoR2(clave,'GET',undefined,segundos)}):DependenciasDocumentosFamilia{
 function conexion(){if(!db)throw Error('Base no disponible');return db;}
 return {
  baseDisponible:()=>!!db,
  almacenamientoDisponible:()=>storage.disponible(),
  consultarDocumentos:(...args)=>repo.consultarDocumentos(conexion(),...args),
  consultarDocumento:(...args)=>repo.consultarDocumento(conexion(),...args),
  firmarDescarga:(clave,segundos)=>storage.firmar(clave,segundos),
  async revisarConAuditoria(familiaId,org,documentoId,estado,motivo,usuario){
   const cliente=await conexion().connect();
   try{
    await cliente.query('BEGIN');
    const {rows}=await repo.actualizarRevision(cliente,familiaId,org,documentoId,estado,motivo,usuario);
    if(!rows.length){await cliente.query('ROLLBACK');return null;}
    await repo.auditarRevision(cliente,usuario,documentoId,familiaId,estado,motivo);
    await cliente.query('COMMIT');return {id:rows[0].id,estado:rows[0].estado};
   }catch(error){await cliente.query('ROLLBACK');throw error;}finally{cliente.release();}
  },
 };
}
export function componerDocumentosFamilia(db:Pool|null){
 return crearControladoresDocumentosFamilia(crearServicioDocumentosFamilia(crearDependenciasDocumentosFamilia(db)));
}
export const {categorias,listar,descargar,revisar}=componerDocumentosFamilia(databasePool);
