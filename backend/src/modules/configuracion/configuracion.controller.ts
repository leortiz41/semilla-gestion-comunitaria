import type {RequestHandler,Response} from 'express';
import {validarConfiguracion} from './configuracion.domain.js';
import * as servicio from './configuracion.service.js';
function responderError(res:Response,error:unknown,mensaje:string){if(error instanceof servicio.ErrorConfiguracion){res.status(error.status).json({message:error.message});return;}console.error(mensaje,error);res.status(500).json({message:mensaje});}
export const consultar:RequestHandler=async(req,res)=>{
 try{const configuracion=await servicio.consultar(req.auth!.organizacionId);res.set('Cache-Control','no-store');res.json({configuracion});}
 catch(error){responderError(res,error,'No se pudo consultar la configuración.');}
};
export const actualizar:RequestHandler=async(req,res)=>{
 const validacion=validarConfiguracion(req.body);
 if(!validacion.ok){res.status(400).json({message:validacion.message});return;}
 try{const configuracion=await servicio.actualizar(req.auth!.organizacionId,req.auth!.sub,validacion.configuracion,validacion.tipo,validacion.datos);res.set('Cache-Control','no-store');res.json({configuracion});}
 catch(error){responderError(res,error,'No fue posible guardar los cambios.');}
};
