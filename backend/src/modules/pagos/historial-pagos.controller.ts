import type {CasosUsoHistorialPagos} from './pagos.ports.js';
import type {RequestHandler} from 'express';
import {interpretarFiltrosHistorial} from './historial-pagos.domain.js';

export function crearControladoresHistorialPagos(casos:CasosUsoHistorialPagos|null){
 const listarHistorialPagos:RequestHandler=async(req,res)=>{
  const filtros=interpretarFiltrosHistorial(req.query);
  if(!filtros){res.status(400).json({message:'Filtros o paginación inválidos.'});return;}
  if(!casos){res.status(503).json({message:'Base de datos no disponible.'});return;}
  try{res.set('Cache-Control','no-store');res.json(await casos.obtenerHistorialPagos(req.auth!.organizacionId,filtros));}
  catch(error){console.error('Error consultando historial financiero:',error);res.status(500).json({message:'No fue posible consultar el historial.'});}
 };
 return {listarHistorialPagos};
}
