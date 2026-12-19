import type {RequestHandler,Response} from 'express';
import {ErrorPlantilla,type crearServicioPlantillas} from './plantillas.service.js';
function error(res:Response,e:unknown){if(e instanceof ErrorPlantilla){res.status(e.status).json({message:e.message});return;}console.error('Error de plantillas documentales',e);res.status(500).json({message:'No se pudo completar la operación documental.'});}
export function crearControladoresPlantillas(s:ReturnType<typeof crearServicioPlantillas>){
 const listar:RequestHandler=async(req,res)=>{try{res.set('Cache-Control','no-store');res.json(await s.listar(req.auth!.organizacionId));}catch(e){error(res,e);}};
 const historial:RequestHandler=async(req,res)=>{try{res.set('Cache-Control','no-store');res.json(await s.historial(req.auth!.organizacionId,req.params.tipo,req.query.antes??'2147483647'));}catch(e){error(res,e);}};
 const publicar:RequestHandler=async(req,res)=>{try{res.set('Cache-Control','no-store');res.status(201).json({plantilla:await s.publicar(req.auth!.organizacionId,req.auth!.sub,req.params.tipo,req.body)});}catch(e){error(res,e);}};
 const evidenciaPublicada:RequestHandler=async(req,res)=>{try{res.set('Cache-Control','no-store');res.json(await s.evidenciaPublicada(req.auth!.organizacionId));}catch(e){error(res,e);}};
 const fichaFamiliarPublicada:RequestHandler=async(req,res)=>{try{res.set('Cache-Control','no-store');res.json(await s.fichaFamiliarPublicada(req.auth!.organizacionId));}catch(e){error(res,e);}};
 return {listar,historial,publicar,evidenciaPublicada,fichaFamiliarPublicada};
}
