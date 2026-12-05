import type {RequestHandler,Response} from 'express';
import {datosPerfilValidos,fotoValida} from './perfil.domain.js';
import * as servicio from './perfil.service.js';
function responderError(res:Response,error:unknown,mensaje:string){if(error instanceof servicio.ErrorPerfil){res.status(error.status).json({message:error.message});return;}console.error(mensaje,error);res.status(500).json({message:mensaje});}
export const consultar:RequestHandler=async(req,res)=>{
 try{const perfil=await servicio.consultarPerfil(req.auth!.sub,req.auth!.organizacionId);res.set('Cache-Control','private, no-store');res.json({perfil});}
 catch(error){responderError(res,error,'No fue posible consultar tu perfil.');}
};
export const actualizar:RequestHandler=async(req,res)=>{
 const nombre=req.body?.nombreVisible,foto=req.body?.foto;
 if(!datosPerfilValidos(nombre,foto)){res.status(400).json({message:'Nombre o fotografía inválidos.'});return;}
 const archivo=typeof foto==='string'?fotoValida(foto):null;
 if(foto!==null&&!archivo){res.status(400).json({message:'La fotografía debe ser JPG, PNG o WEBP y pesar menos de 200 KB.'});return;}
 try{const perfil=await servicio.actualizarPerfil(req.auth!.sub,req.auth!.organizacionId,nombre,archivo);res.set('Cache-Control','private, no-store');res.json({perfil});}
 catch(error){responderError(res,error,'No fue posible guardar tu perfil.');}
};
