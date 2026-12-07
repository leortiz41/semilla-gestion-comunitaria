import {respuesta,type DatosConfiguracion} from './configuracion.domain.js';
import type {DependenciasConfiguracion} from './configuracion.ports.js';
export class ErrorConfiguracion extends Error{constructor(public status:number,message:string){super(message);}}
export function crearServicioConfiguracion(deps:DependenciasConfiguracion|null){
 function dependencias(){if(!deps)throw new ErrorConfiguracion(503,'Configuración no disponible.');return deps;}
 async function consultar(org:string){
  const {rows}=await dependencias().persistencia.consultarConfiguracion(org);
  if(!rows.length)throw new ErrorConfiguracion(404,'Organización no disponible.');
  return respuesta(rows[0]);
 }
 async function actualizar(org:string,usuario:string,d:DatosConfiguracion,tipo:string|null,datos:string|null){
  return dependencias().transaccion(async repo=>{
   const actual=await repo.consultarConfiguracion(org);
   if(!actual.rows.length)throw new ErrorConfiguracion(404,'Organización no disponible.');
   const nuevo=await repo.guardarConfiguracion(org,usuario,d,tipo,datos);
   if(!nuevo.rows.length)throw Error('NO_GUARDADO');
   await repo.auditarConfiguracion(usuario,org,actual.rows[0],d);
   const lectura=await repo.consultarConfiguracion(org);
   if(!lectura.rows.length)throw Error('NO_GUARDADO');
   return respuesta(lectura.rows[0]);
  });
 }
 return {consultar,actualizar};
}
