import type {RequestHandler} from 'express';
import {tokensBusqueda} from './busqueda.domain.js';
import type {crearServicioBusqueda} from './busqueda.service.js';
export function crearControladorBusqueda(servicio:ReturnType<typeof crearServicioBusqueda>|null):RequestHandler{
 return async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  const tokens=tokensBusqueda(req.query.q);
  if(!tokens){res.status(400).json({message:'Escribí entre 2 y 80 caracteres, hasta 8 palabras.'});return;}
  if(!servicio){res.status(503).json({message:'Búsqueda no disponible.'});return;}
  try{res.json({resultados:await servicio(req.auth!,tokens)});}
  catch(error){console.error('Error consultando búsqueda global:',error instanceof Error?error.name:'Error');res.status(500).json({message:'No se pudo completar la búsqueda.'});}
 };
}
