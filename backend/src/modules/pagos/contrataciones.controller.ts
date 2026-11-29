import type {RequestHandler} from 'express';
import {databasePool} from '../../config/database.js';
import {esUuid} from '../../domain/expediente.js';
import {importeValido} from '../../domain/controles-financieros.js';
import {obtenerOpciones,registrarContratacion,ErrorContratacion} from './contrataciones.service.js';
const texto=(valor:unknown,max:number)=>typeof valor==='string'&&valor.trim().length>0&&valor.trim().length<=max;
export const listarOpciones:RequestHandler=async(req,res)=>{
 if(!databasePool){res.status(503).json({message:'Base no disponible.'});return;}
 try{const resultado=await obtenerOpciones(databasePool,req.auth!.organizacionId);res.set('Cache-Control','no-store');res.json(resultado);}
 catch(error){console.error('Error en catálogos de pagos:',error);res.status(500).json({message:'No se pudieron consultar las opciones.'});}
};
export const crearContrato:RequestHandler=async(req,res)=>{
 const d=req.body||{};
 if(!esUuid(d.proyectoId)||!texto(d.primerNombre,100)||!texto(d.primerApellido,100)||!texto(d.cargo,120)||!texto(d.tipoContrato,80)||!importeValido(d.valorContrato)){
 res.status(400).json({message:'Completá proyecto, persona, cargo, tipo y valor del contrato.'});return;}
 if(!databasePool){res.status(503).json({message:'Base no disponible.'});return;}
 try{res.status(201).json(await registrarContratacion(databasePool,req.auth!,d));}
 catch(error){if(error instanceof ErrorContratacion){res.status(error.status).json({message:error.message});return;}console.error('Error creando contrato:',error);res.status(500).json({message:'No se pudo registrar la contratación.'});}
};
