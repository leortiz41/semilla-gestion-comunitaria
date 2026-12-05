import {databasePool} from '../../config/database.js';
import type {FotoPerfil} from './perfil.domain.js';
import * as repo from './perfil.repository.js';
export class ErrorPerfil extends Error{constructor(public status:number,message:string){super(message);}}
function pool(){if(!databasePool)throw new ErrorPerfil(503,'Perfil no disponible.');return databasePool;}
export async function consultarPerfil(usuario:string,org:string){
 const {rows}=await repo.consultarPerfil(pool(),usuario,org);
 if(!rows.length)throw new ErrorPerfil(404,'No se encontró tu perfil.');
 const p=rows[0];
 return {nombreVisible:p.nombreVisible||p.nombreRegistro||'',foto:p.fotoBase64&&p.fotoTipo?'data:'+p.fotoTipo+';base64,'+p.fotoBase64:null,email:p.email,organizacion:p.organizacion,ultimoAcceso:p.ultimoAcceso};
}
export async function actualizarPerfil(usuario:string,org:string,nombre:string,archivo:FotoPerfil|null){
 const cliente=await pool().connect();
 try{
  await cliente.query('BEGIN');
  const {rows}=await repo.bloquearCuenta(cliente,usuario,org);
  if(!rows.length)throw new ErrorPerfil(404,'Cuenta no disponible.');
  await repo.guardarPerfil(cliente,usuario,org,nombre,archivo);
  await repo.auditarPerfil(cliente,usuario);
  await cliente.query('COMMIT');
  return {nombreVisible:nombre.trim(),foto:archivo?'data:'+archivo.tipo+';base64,'+archivo.datos:null};
 }catch(error){await cliente.query('ROLLBACK');throw error;}finally{cliente.release();}
}
