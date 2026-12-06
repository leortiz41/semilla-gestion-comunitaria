import type {CasosUsoEvidenciasPago} from './pagos.ports.js';
import type {RequestHandler,Response} from 'express';
import {esUuid} from '../../domain/expediente.js';
import {tipoEvidenciaValido,mimeEvidenciaValido} from './evidencias-pago.domain.js';
import {ErrorEvidenciaPago} from './evidencias-pago.service.js';
function fallo(res:Response,error:unknown){if(error instanceof ErrorEvidenciaPago){res.status(error.status).json({message:error.message});return;}console.error('Error de evidencia financiera:',error instanceof Error?error.name:'Error');res.status(500).json({message:'No se pudo completar la operación documental.'});}
export function crearControladoresEvidenciasPago(casos:CasosUsoEvidenciasPago|null){
 const adjuntarEvidencia:RequestHandler=async(req,res)=>{
  const id=req.params.id,tipo=req.query.tipo,mime=req.headers['content-type']?.split(';')[0].trim().toLowerCase();
  if(typeof id!=='string'||!esUuid(id)||!tipoEvidenciaValido(tipo)||!mimeEvidenciaValido(mime)||!Buffer.isBuffer(req.body)){res.status(400).json({message:'Desembolso, tipo o archivo inválido.'});return;}
  if(!casos){res.status(503).json({message:'Base no disponible.'});return;}
  try{res.set('Cache-Control','no-store');res.status(201).json(await casos.cargarEvidenciaPago(req.auth!,id,tipo,mime,req.body));}catch(error){fallo(res,error);}
 };
 const listarEvidencias:RequestHandler=async(req,res)=>{
  const id=req.params.id;
  if(typeof id!=='string'||!esUuid(id)){res.status(400).json({message:'Desembolso inválido.'});return;}
  if(!casos){res.status(503).json({message:'Base no disponible.'});return;}
  try{res.set('Cache-Control','no-store');res.json(await casos.consultarEvidenciasPago(req.auth!,id));}catch(error){fallo(res,error);}
 };
 const descargarEvidencia:RequestHandler=async(req,res)=>{
  const id=req.params.id,evidenciaId=req.params.evidenciaId;
  if(typeof id!=='string'||typeof evidenciaId!=='string'||!esUuid(id)||!esUuid(evidenciaId)){res.status(400).json({message:'Evidencia inválida.'});return;}
  if(!casos){res.status(503).json({message:'Base no disponible.'});return;}
  try{const a=await casos.descargarEvidenciaPago(req.auth!,id,evidenciaId);
  const extension=a.mime==='application/pdf'?'pdf':a.mime==='image/png'?'png':'jpg';
  res.set('Cache-Control','private, no-store');res.set('X-Content-Type-Options','nosniff');res.set('Content-Type',a.mime);res.set('Content-Disposition',`attachment; filename="evidencia-${evidenciaId}.${extension}"`);res.send(Buffer.from(a.datos));}catch(error){fallo(res,error);}
 };

 const eliminarEvidencia:RequestHandler=async(req,res)=>{
  const id=req.params.id,evidenciaId=req.params.evidenciaId;
  if(typeof id!=='string'||typeof evidenciaId!=='string'||!esUuid(id)||!esUuid(evidenciaId)){res.status(400).json({message:'Evidencia inválida.'});return;}
  if(!casos){res.status(503).json({message:'Base no disponible.'});return;}
  try{res.set('Cache-Control','no-store');res.json(await casos.eliminarEvidenciaPago(req.auth!,id,evidenciaId));}catch(error){fallo(res,error);}
 };
 return {adjuntarEvidencia,listarEvidencias,descargarEvidencia,eliminarEvidencia};
}
