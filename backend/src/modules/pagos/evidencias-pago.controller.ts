import type {RequestHandler,Response} from 'express';
import {databasePool} from '../../config/database.js';
import {esUuid} from '../../domain/expediente.js';
import {tipoEvidenciaValido,mimeEvidenciaValido} from './evidencias-pago.domain.js';
import {cargarEvidenciaPago,consultarEvidenciasPago,descargarEvidenciaPago,eliminarEvidenciaPago,ErrorEvidenciaPago} from './evidencias-pago.service.js';
function fallo(res:Response,error:unknown){if(error instanceof ErrorEvidenciaPago){res.status(error.status).json({message:error.message});return;}console.error('Error de evidencia financiera:',error instanceof Error?error.name:'Error');res.status(500).json({message:'No se pudo completar la operación documental.'});}
export const adjuntarEvidencia:RequestHandler=async(req,res)=>{
 const id=req.params.id,tipo=req.query.tipo,mime=req.headers['content-type']?.split(';')[0].trim().toLowerCase();
 if(typeof id!=='string'||!esUuid(id)||!tipoEvidenciaValido(tipo)||!mimeEvidenciaValido(mime)||!Buffer.isBuffer(req.body)){res.status(400).json({message:'Desembolso, tipo o archivo inválido.'});return;}
 if(!databasePool){res.status(503).json({message:'Base no disponible.'});return;}
 try{res.set('Cache-Control','no-store');res.status(201).json(await cargarEvidenciaPago(databasePool,req.auth!,id,tipo,mime,req.body));}catch(error){fallo(res,error);}
};
export const listarEvidencias:RequestHandler=async(req,res)=>{
 const id=req.params.id;
 if(typeof id!=='string'||!esUuid(id)){res.status(400).json({message:'Desembolso inválido.'});return;}
 if(!databasePool){res.status(503).json({message:'Base no disponible.'});return;}
 try{res.set('Cache-Control','no-store');res.json(await consultarEvidenciasPago(databasePool,req.auth!,id));}catch(error){fallo(res,error);}
};
export const descargarEvidencia:RequestHandler=async(req,res)=>{
 const id=req.params.id,evidenciaId=req.params.evidenciaId;
 if(typeof id!=='string'||typeof evidenciaId!=='string'||!esUuid(id)||!esUuid(evidenciaId)){res.status(400).json({message:'Evidencia inválida.'});return;}
 if(!databasePool){res.status(503).json({message:'Base no disponible.'});return;}
 try{const a=await descargarEvidenciaPago(databasePool,req.auth!,id,evidenciaId);
 const extension=a.mime==='application/pdf'?'pdf':a.mime==='image/png'?'png':'jpg';
 res.set('Cache-Control','private, no-store');res.set('X-Content-Type-Options','nosniff');res.set('Content-Type',a.mime);res.set('Content-Disposition',`attachment; filename="evidencia-${evidenciaId}.${extension}"`);res.send(Buffer.from(a.datos));}catch(error){fallo(res,error);}
};

export const eliminarEvidencia:RequestHandler=async(req,res)=>{
 const id=req.params.id,evidenciaId=req.params.evidenciaId;
 if(typeof id!=='string'||typeof evidenciaId!=='string'||!esUuid(id)||!esUuid(evidenciaId)){res.status(400).json({message:'Evidencia inválida.'});return;}
 if(!databasePool){res.status(503).json({message:'Base no disponible.'});return;}
 try{res.set('Cache-Control','no-store');res.json(await eliminarEvidenciaPago(databasePool,req.auth!,id,evidenciaId));}catch(error){fallo(res,error);}
};
