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
 return {baseDisponible,almacenamientoDisponible,listarDocumentos,prepararDescarga,revisarDocumento};
}
