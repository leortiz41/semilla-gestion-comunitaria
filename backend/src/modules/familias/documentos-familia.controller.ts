import type {RequestHandler} from 'express';
import {esUuid} from '../../domain/expediente.js';
import {categoriasExpediente} from './documentos-familia.domain.js';
import {ErrorDocumentoFamilia} from './documentos-familia.service.js';
import type {crearServicioDocumentosFamilia} from './documentos-familia.service.js';
export function crearControladoresDocumentosFamilia(servicio:ReturnType<typeof crearServicioDocumentosFamilia>){
const categorias:RequestHandler=(_req,res)=>{res.json({categorias:categoriasExpediente,requisitosObligatoriosDefinidos:false});};
const listar:RequestHandler=async(req,res)=>{
 if(!esUuid(req.params.familiaId)){res.status(400).json({message:'Familia inválida.'});return;}
 try{
 if(!servicio.baseDisponible()){res.status(503).json({message:'Base de datos no disponible.'});return;}
 const documentos=await servicio.listarDocumentos(req.params.familiaId,req.auth!.organizacionId);
 res.set('Cache-Control','no-store');res.json({documentos});
 }catch(error){console.error('Error consultando documentos familiares:',error);res.status(500).json({message:'No fue posible consultar los documentos.'});}
};
const descargar:RequestHandler=async(req,res)=>{
 const {familiaId,documentoId}=req.params;
 if(!esUuid(familiaId)||!esUuid(documentoId)){res.status(400).json({message:'Documento inválido.'});return;}
 try{
 if(!servicio.almacenamientoDisponible()){res.status(503).json({message:'Almacenamiento privado no disponible.'});return;}
 const resultado=await servicio.prepararDescarga(familiaId,req.auth!.organizacionId,documentoId);
 if(!resultado){res.status(404).json({message:'Documento no disponible.'});return;}
 res.set('Cache-Control','no-store');res.json(resultado);
 }catch(error){console.error('Error preparando descarga privada:',error);res.status(503).json({message:'No fue posible preparar la descarga.'});}
};
const revisar:RequestHandler=async(req,res)=>{
 const {familiaId,documentoId}=req.params;
 const estado=req.body?.estado,motivo=typeof req.body?.motivo==='string'?req.body.motivo.trim():'';
 if(!esUuid(familiaId)||!esUuid(documentoId)||!['APROBADO','RECHAZADO'].includes(estado)||motivo.length>2000||(estado==='RECHAZADO'&&!motivo)){res.status(400).json({message:'Revisión inválida. El rechazo requiere un motivo.'});return;}
 if(!servicio.baseDisponible()){res.status(503).json({message:'Base de datos no disponible.'});return;}
 try{const resultado=await servicio.revisarDocumento(familiaId,req.auth!.organizacionId,documentoId,estado,motivo,req.auth!.sub);
 if(!resultado){res.status(409).json({message:'Documento no disponible, ya revisado o cargado por el mismo revisor.'});return;}
 res.json(resultado);
 }catch(error){console.error('Error revisando documento familiar:',error);res.status(500).json({message:'No fue posible revisar el documento.'});}
};

const cargar:RequestHandler=async(req,res)=>{
 const familia=req.params.familiaId,tipo=req.query.tipo,mime=req.headers['content-type']?.split(';')[0].trim().toLowerCase();
 if(!esUuid(familia)||typeof tipo!=='string'||!mime||!Buffer.isBuffer(req.body)){res.status(400).json({message:'Familia, categoría o archivo inválido.'});return;}
 try{res.set('Cache-Control','no-store');res.status(201).json(await servicio.cargarDocumento(familia,req.auth!.organizacionId,req.auth!.sub,tipo,mime,req.body));}
 catch(error){if(error instanceof ErrorDocumentoFamilia){res.status(error.status).json({message:error.message});return;}console.error('Error cargando expediente familiar:',error instanceof Error?error.name:'Error');res.status(503).json({message:'No fue posible guardar el archivo privado. Verificá el almacenamiento.'});}
};
const retirar:RequestHandler=async(req,res)=>{
 const {familiaId,documentoId}=req.params;
 if(!esUuid(familiaId)||!esUuid(documentoId)){res.status(400).json({message:'Archivo inválido.'});return;}
 try{res.set('Cache-Control','no-store');res.json(await servicio.retirarDocumento(familiaId,req.auth!.organizacionId,documentoId,req.auth!.sub));}
 catch(error){if(error instanceof ErrorDocumentoFamilia){res.status(error.status).json({message:error.message});return;}console.error('Error retirando archivo familiar:',error instanceof Error?error.name:'Error');res.status(500).json({message:'No fue posible quitar el archivo.'});}
};
return {categorias,listar,descargar,revisar,cargar,retirar};
}
