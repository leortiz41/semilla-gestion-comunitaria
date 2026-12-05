import {databasePool} from '../../config/database.js';
import {firmarObjetoR2,r2Disponible} from '../../infrastructure/storage/r2-evidencias.service.js';
import * as repo from './documentos-familia.repository.js';
export function baseDisponible(){return !!databasePool;}
export function almacenamientoDisponible(){return !!databasePool&&r2Disponible();}
export async function listarDocumentos(familiaId:string,org:string){if(!databasePool)throw Error('Base no disponible');return (await repo.consultarDocumentos(databasePool,familiaId,org)).rows;}
export async function prepararDescarga(familiaId:string,org:string,documentoId:string){
 if(!databasePool||!r2Disponible())throw Error('Almacenamiento no disponible');
 const {rows}=await repo.consultarDocumento(databasePool,familiaId,org,documentoId);
 return rows.length?{url:await firmarObjetoR2(rows[0].clave,'GET',undefined,120),venceEnSegundos:120}:null;
}
export async function revisarDocumento(familiaId:string,org:string,documentoId:string,estado:string,motivo:string,usuario:string){
 if(!databasePool)throw Error('Base no disponible');
 const cliente=await databasePool.connect();
 try{
 await cliente.query('BEGIN');
 const {rows}=await repo.actualizarRevision(cliente,familiaId,org,documentoId,estado,motivo,usuario);
 if(!rows.length){await cliente.query('ROLLBACK');return null;}
 await repo.auditarRevision(cliente,usuario,documentoId,familiaId,estado,motivo);
 await cliente.query('COMMIT');return {id:rows[0].id,estado:rows[0].estado};
 }catch(error){await cliente.query('ROLLBACK');throw error;}finally{cliente.release();}
}
