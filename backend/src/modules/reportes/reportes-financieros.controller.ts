import type {RequestHandler} from 'express';
import type {obtenerReporteFinanciero} from './reportes-financieros.service.js';

type Consultar=(organizacionId:string)=>ReturnType<typeof obtenerReporteFinanciero>;
export function crearControladorFinanciero(consultar:Consultar|null):RequestHandler{
  return async(req,res,next)=>{
    res.set('Cache-Control','private, no-store');
    if(!req.auth){res.status(401).json({message:'Se requiere autenticación.'});return;}
    if(!consultar){res.status(503).json({message:'Base de datos no disponible.'});return;}
    try{res.json(await consultar(req.auth.organizacionId));}
    catch(error){next(error);}
  };
}
