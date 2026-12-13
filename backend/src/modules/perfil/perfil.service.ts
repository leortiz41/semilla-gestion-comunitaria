import type {FotoPerfil} from './perfil.domain.js';
import type {DependenciasPerfil} from './perfil.ports.js';
export class ErrorPerfil extends Error{constructor(public status:number,message:string){super(message);}}
export function crearServicioPerfil(deps:DependenciasPerfil|null){
 function dependencias(){if(!deps)throw new ErrorPerfil(503,'Perfil no disponible.');return deps;}
 async function consultarPerfil(usuario:string,org:string){
  const {rows}=await dependencias().persistencia.consultarPerfil(usuario,org);
  if(!rows.length)throw new ErrorPerfil(404,'No se encontró tu perfil.');
  const p=rows[0];
  return {nombreVisible:p.nombreVisible||p.nombreRegistro||'',foto:p.fotoBase64&&p.fotoTipo?'data:'+p.fotoTipo+';base64,'+p.fotoBase64:null,email:p.email,organizacion:p.organizacion,ultimoAcceso:p.ultimoAcceso};
 }
 async function actualizarPerfil(usuario:string,org:string,nombre:string,archivo:FotoPerfil|null){
  return dependencias().transaccion(async repo=>{
   const {rows}=await repo.bloquearCuenta(usuario,org);
   if(!rows.length)throw new ErrorPerfil(404,'Cuenta no disponible.');
   await repo.guardarPerfil(usuario,org,nombre,archivo);
   await repo.auditarPerfil(usuario);
   return {nombreVisible:nombre.trim(),foto:archivo?'data:'+archivo.tipo+';base64,'+archivo.datos:null};
  });
 }
 return {consultarPerfil,actualizarPerfil};
}
