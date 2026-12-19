import {randomUUID} from 'node:crypto';
import {validarArchivoFamilia} from './documentos-familia.domain.js';
export class ErrorDocumentoFamilia extends Error{constructor(public status:number,message:string){super(message);}}
import type {DependenciasDocumentosFamilia} from './documentos-familia.ports.js';
export function crearServicioDocumentosFamilia(deps:DependenciasDocumentosFamilia){
 function baseDisponible(){return deps.baseDisponible();}
 function almacenamientoDisponible(){return baseDisponible()&&deps.almacenamientoDisponible();}
 async function listarDocumentos(familiaId:string,org:string){
  if(!baseDisponible())throw Error('Base no disponible');
  return (await deps.consultarDocumentos(familiaId,org)).rows;
 }
 async function prepararDescarga(familiaId:string,org:string,documentoId:string){
  if(!almacenamientoDisponible())throw Error('Almacenamiento no disponible');
  const {rows}=await deps.consultarDocumento(familiaId,org,documentoId);
  return rows.length?{url:await deps.firmarDescarga(rows[0].clave,120),venceEnSegundos:120}:null;
 }
 async function revisarDocumento(familiaId:string,org:string,documentoId:string,estado:string,motivo:string,usuario:string){
  if(!baseDisponible())throw Error('Base no disponible');
  return deps.revisarConAuditoria(familiaId,org,documentoId,estado,motivo,usuario);
 }
 async function cargarDocumento(familia:string,org:string,usuario:string,tipo:string,mime:string,datos:Buffer){
  if(!validarArchivoFamilia(tipo,mime,datos))throw new ErrorDocumentoFamilia(400,'El archivo no corresponde a la categoría o supera 10 MB.');
  if(!baseDisponible())throw new ErrorDocumentoFamilia(503,'Base de datos no disponible.');
  if(!await deps.familiaDisponible(familia,org))throw new ErrorDocumentoFamilia(404,'Familia no disponible o inactiva.');
  if(!almacenamientoDisponible())throw new ErrorDocumentoFamilia(503,'Almacenamiento privado no disponible.');
  const id=randomUUID(),clave=`organizaciones/${org}/familias/${familia}/${id}`;
  const extension=mime==='application/pdf'?'pdf':mime==='image/png'?'png':mime==='image/webp'?'webp':'jpg';
  const nombre=`${tipo.toLowerCase().replaceAll('_','-')}-${id.slice(0,8)}.${extension}`;
  try{
   await deps.cargarObjeto(clave,mime,datos);
   if(!await deps.registrarConAuditoria({id,familia,org,usuario,tipo,mime,clave,nombre,tamano:datos.length}))throw new ErrorDocumentoFamilia(409,'La familia dejó de estar disponible durante la carga.');
  }catch(error){
   // Si el resultado del commit es incierto, no borrar un objeto posiblemente registrado.
   try{const existe=await deps.consultarDocumento(familia,org,id);if(!existe.rows.length)await deps.eliminarObjeto(clave);}
   catch{console.warn('Limpieza de archivo familiar pendiente:',id);}
   throw error;
  }
  return {id,tipoDocumento:tipo,nombreArchivo:nombre};
 }
 async function retirarDocumento(familia:string,org:string,id:string,usuario:string){
  if(!baseDisponible())throw new ErrorDocumentoFamilia(503,'Base de datos no disponible.');
  const retirado=await deps.retirarConAuditoria(familia,org,id,usuario);
  if(!retirado)throw new ErrorDocumentoFamilia(404,'Archivo no disponible en este expediente.');
  // Tras el commit, el archivo deja de estar disponible en la API. Solo borrar claves propias.
  if(retirado.clave!==`organizaciones/${org}/familias/${familia}/${id}`)return {id,limpiezaPendiente:true};
  try{await deps.eliminarObjeto(retirado.clave);return {id,limpiezaPendiente:false};}
  catch{console.warn('Limpieza de respaldo familiar pendiente:',id);return {id,limpiezaPendiente:true};}
 }
 return {baseDisponible,almacenamientoDisponible,listarDocumentos,prepararDescarga,revisarDocumento,cargarDocumento,retirarDocumento};
}
