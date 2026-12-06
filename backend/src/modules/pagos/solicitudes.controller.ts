import type {CasosUsoSolicitudes} from './pagos.ports.js';
import type { RequestHandler } from 'express';
import { esUuid } from '../../domain/expediente.js';
import { importeValido } from '../../domain/controles-financieros.js';
import {ErrorSolicitudPago} from './solicitudes.service.js';

export function crearControladoresSolicitudes(casos:CasosUsoSolicitudes|null){
 const crearSolicitud:RequestHandler=async(req,res)=>{
  const d=req.body||{};
  if(!esUuid(d.proyectoId)||typeof d.concepto!=='string'||!d.concepto.trim()||d.concepto.trim().length>400||!importeValido(d.monto)||!['PROVEEDOR','PERSONAL'].includes(d.destinatarioTipo)||!esUuid(d.destinatarioId)){
   res.status(400).json({message:'Seleccioná proyecto, beneficiario, concepto e importe válido.'});return;
  }
  if(!casos){res.status(503).json({message:'Base no disponible.'});return;}
  try{res.status(201).json(await casos.crearSolicitudPago(req.auth!,d));}
  catch(error){if(error instanceof ErrorSolicitudPago){res.status(error.status).json({message:error.message});return;}console.error('Error solicitando pago:',error);res.status(500).json({message:'No se pudo registrar la solicitud.'});}
 };
 const revisarSolicitud:RequestHandler=async(req,res)=>{
  const id=req.params.id,estado=req.body?.estado;
  const motivo=typeof req.body?.motivo==='string'?req.body.motivo.trim():'';
  if(typeof id!=='string'||!esUuid(id)||!['APROBADA','RECHAZADA'].includes(estado)||(estado==='RECHAZADA'&&!motivo)||motivo.length>2000){
   res.status(400).json({message:'Estado o motivo de revisión no válido.'});return;
  }
  if(!casos){res.status(503).json({message:'Base no disponible.'});return;}
  try{res.json(await casos.revisarSolicitudPago(req.auth!,id,estado,motivo));}
  catch(error){if(error instanceof ErrorSolicitudPago){res.status(error.status).json({message:error.message});return;}console.error('Error revisando pago:',error);res.status(500).json({message:'No se pudo revisar la solicitud.'});}
 };
 return {crearSolicitud,revisarSolicitud};
}
