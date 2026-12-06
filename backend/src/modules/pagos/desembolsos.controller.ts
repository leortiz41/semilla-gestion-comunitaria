import type {CasosUsoDesembolsos} from './pagos.ports.js';
import {validarEntrega} from './confirmacion-pago.domain.js';
import type {RequestHandler} from 'express';
import {esUuid} from '../../domain/expediente.js';
import {importeValido} from '../../domain/controles-financieros.js';
import {ErrorDesembolso} from './desembolsos.service.js';
export function crearControladoresDesembolsos(casos:CasosUsoDesembolsos|null){
 const registrarAbono:RequestHandler=async(req,res)=>{
  const id=req.params.id,d=req.body||{};
  if(typeof id!=='string'||!esUuid(id)||!importeValido(d.monto)||!['EFECTIVO','TRANSFERENCIA','CHEQUE','OTRO'].includes(d.metodo)||(d.referencia!=null&&(typeof d.referencia!=='string'||d.referencia.length>120))){res.status(400).json({message:'Importe, método o referencia inválidos.'});return;}
  if(!casos){res.status(503).json({message:'Base no disponible.'});return;}
  try{res.status(201).json(await casos.registrarDesembolso(req.auth!,id,{monto:d.monto,metodo:d.metodo,referencia:typeof d.referencia==='string'?d.referencia.trim():''}));}catch(error){if(error instanceof ErrorDesembolso){res.status(error.status).json({message:error.message});return;}console.error('Error registrando abono:',error);res.status(500).json({message:'No se pudo registrar el abono.'});}
 };
 const confirmarAbono:RequestHandler=async(req,res)=>{
  const id=req.params.id;
  if(typeof id!=='string'||!esUuid(id)){res.status(400).json({message:'Abono no válido.'});return;}
  if(!casos){res.status(503).json({message:'Base no disponible.'});return;}
  if(!validarEntrega(req.body)){res.status(400).json({message:'Completá fecha efectiva, receptor y observaciones válidas.'});return;}
  try{res.json(await casos.confirmarDesembolso(req.auth!,id,req.body));}catch(error){if(error instanceof ErrorDesembolso){res.status(error.status).json({message:error.message});return;}console.error('Error confirmando abono:',error);res.status(500).json({message:'No se pudo confirmar el abono.'});}
 };
 return {registrarAbono,confirmarAbono};
}
