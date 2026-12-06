import type {CasosUsoContrataciones} from './pagos.ports.js';
import type {RequestHandler} from 'express';
import {esUuid} from '../../domain/expediente.js';
import {importeValido} from '../../domain/controles-financieros.js';
import {ErrorContratacion} from './contrataciones.service.js';
const texto=(valor:unknown,max:number)=>typeof valor==='string'&&valor.trim().length>0&&valor.trim().length<=max;
export function crearControladoresContrataciones(casos:CasosUsoContrataciones|null){
 const listarOpciones:RequestHandler=async(req,res)=>{
  if(!casos){res.status(503).json({message:'Base no disponible.'});return;}
  try{const resultado=await casos.obtenerOpciones(req.auth!.organizacionId);res.set('Cache-Control','no-store');res.json(resultado);}
  catch(error){console.error('Error en catálogos de pagos:',error);res.status(500).json({message:'No se pudieron consultar las opciones.'});}
 };
 const crearContrato:RequestHandler=async(req,res)=>{
  const d=req.body||{};
  if(!esUuid(d.proyectoId)||!texto(d.primerNombre,100)||!texto(d.primerApellido,100)||!texto(d.cargo,120)||!texto(d.tipoContrato,80)||!importeValido(d.valorContrato)){
  res.status(400).json({message:'Completá proyecto, persona, cargo, tipo y valor del contrato.'});return;}
  if(!casos){res.status(503).json({message:'Base no disponible.'});return;}
  try{res.status(201).json(await casos.registrarContratacion(req.auth!,d));}
  catch(error){if(error instanceof ErrorContratacion){res.status(error.status).json({message:error.message});return;}console.error('Error creando contrato:',error);res.status(500).json({message:'No se pudo registrar la contratación.'});}
 };
 return {listarOpciones,crearContrato};
}
