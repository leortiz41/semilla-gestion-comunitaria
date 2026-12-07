import type {RequestHandler} from 'express';
import {validarAsignacion} from './asignacion-viviendas.domain.js';
import {ErrorAsignacion} from './asignacion-viviendas.service.js';
import type {crearServicioAsignacionViviendas} from './asignacion-viviendas.service.js';
export function crearControladoresAsignacionViviendas(servicio:ReturnType<typeof crearServicioAsignacionViviendas>){
const opciones:RequestHandler=async(req,res)=>{
 try{const datos=await servicio.opciones(req.auth!.organizacionId);res.set('Cache-Control','no-store');res.json(datos);}
 catch(error){if(error instanceof ErrorAsignacion){res.status(error.status).json({message:'Base de datos no disponible.'});return;}console.error('Error consultando opciones de asignación:',error);res.status(500).json({message:'No se pudo cargar el asistente de viviendas.'});}
};
const asignar:RequestHandler=async(req,res)=>{
 const d=validarAsignacion(req.body||{});
 if(!d){res.status(400).json({message:'Seleccioná familia, brigada, cuenta y datos de evaluación válidos.'});return;}
 try{res.status(201).json(await servicio.asignar(d,req.auth!.organizacionId,req.auth!.sub));}
 catch(error){if(error instanceof ErrorAsignacion){res.status(error.status).json({message:error.message});return;}console.error('Error asignando vivienda:',error);res.status(500).json({message:'No fue posible completar la asignación; ningún cambio parcial fue guardado.'});}
};

return {opciones,asignar};
}
