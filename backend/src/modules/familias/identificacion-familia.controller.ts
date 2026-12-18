import type {RequestHandler} from 'express';
import {esUuid} from '../../domain/expediente.js';
import {camposFamilia,datosReferente,filtrosFamilia,tipoReferente} from './familias.domain.js';
import type {CasosIdentificacionFamilia} from './identificacion-familia.service.js';
export function crearControladoresIdentificacionFamilia(casos:CasosIdentificacionFamilia|null){
 const buscarFamiliasPaginadas:RequestHandler=async(req,res)=>{
  const f=filtrosFamilia(req.query);if(!f){res.status(400).json({message:'Filtros no válidos.'});return;}
  if(!casos){res.sendStatus(503);return;}
  try{res.setHeader('Cache-Control','no-store');res.json(await casos.buscar(req.auth!.organizacionId,f));}catch(error){console.error('Error buscando expedientes:',error);res.status(500).json({message:'No fue posible buscar familias.'});}
 };
 const registrarConReferente:RequestHandler=async(req,res)=>{
  const d=camposFamilia({...req.body,nombreReferencia:req.body?.nombreReferencia||''}),r=datosReferente(req.body?.referente);
  if(!d.comunidadId||!esUuid(d.comunidadId)||d.numeroCasa===null||d.numeroCasa.length>30||d.direccionReferencia===null||(req.body?.nombreReferencia&&!d.nombreReferencia)||!r){res.status(400).json({message:'Revisá comunidad, nombre y apellido del referente y datos de vivienda.'});return;}
  if(!casos){res.sendStatus(503);return;}
  try{const familia=await casos.registrar(d,r,req.auth!.organizacionId);if(!familia){res.status(404).json({message:'Comunidad no autorizada o inactiva.'});return;}res.status(201).json(familia);}catch(error){console.error('Error registrando expediente:',error);res.status(500).json({message:'No fue posible registrar la familia.'});}
 };
 const actualizarReferente:RequestHandler=async(req,res)=>{
  const id=req.params.familiaId,m=req.body?.miembroId,t=tipoReferente(req.body?.tipo);
  if(!esUuid(id)||!esUuid(m)||!t){res.status(400).json({message:'Seleccioná un integrante activo y su relación con el hogar.'});return;}
  if(!casos){res.sendStatus(503);return;}
  try{if(!await casos.asignar(id,m,t,req.auth!.organizacionId,req.auth!.sub)){res.status(404).json({message:'Familia o integrante no disponible.'});return;}res.sendStatus(204);}catch(error){console.error('Error asignando referente:',error);res.status(500).json({message:'No fue posible actualizar el referente.'});}
 };
 return {buscarFamiliasPaginadas,registrarConReferente,actualizarReferente};
}
