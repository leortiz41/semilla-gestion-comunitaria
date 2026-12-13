import type {RequestHandler} from 'express';
import {esUuid} from '../../domain/expediente.js';
import {validarPaneles,validarNodos} from './mapa-impacto.domain.js';
import type {crearServicioMapaImpacto} from './mapa-impacto.service.js';
export function crearControladoresMapaImpacto(servicio:ReturnType<typeof crearServicioMapaImpacto>){
const listar:RequestHandler=async(req,res)=>{
 try{res.json({proyectos:await servicio.listarProyectos(req.auth!.organizacionId)});}
 catch(error){console.error('Error consultando proyectos para el mapa:',error);res.status(500).json({message:'No fue posible consultar los proyectos del mapa.'});}
};
const detalle:RequestHandler=async(req,res)=>{
 const {proyectoId}=req.params;
 if(!esUuid(proyectoId)){res.status(400).json({message:'Seleccioná un proyecto válido.'});return;}
 try{const mapa=await servicio.obtenerMapa(proyectoId,req.auth!.organizacionId);
 if(!mapa){res.status(404).json({message:'Proyecto no disponible en tu organización.'});return;}res.json(mapa);}
 catch(error){console.error('Error construyendo mapa de impacto:',error);res.status(500).json({message:'No fue posible construir el mapa de impacto.'});}
};
const enlace:RequestHandler=async(req,res)=>{
 const {proyectoId,evidenciaId}=req.params;
 if(!esUuid(proyectoId)||!esUuid(evidenciaId)){res.status(400).json({message:'La fotografía solicitada no es válida.'});return;}
 try{const r=await servicio.obtenerEnlace(proyectoId,evidenciaId,req.auth!.organizacionId);
 if(r.estado==='ok'){res.setHeader('Cache-Control','no-store');res.json({url:r.url});return;}
 if(r.estado==='no_configurado'){res.status(503).json({message:'El almacenamiento R2 no está configurado.'});return;}
 res.status(404).json({message:r.estado==='no_encontrada'?'Fotografía no encontrada en tu organización.':'La fotografía no tiene una ubicación válida.'});}
 catch(error){console.error('Error renovando enlace de evidencia del mapa:',error);res.status(500).json({message:'No fue posible renovar el enlace de la fotografía.'});}
};
const leer:RequestHandler=async(req,res)=>{
 const {proyectoId}=req.params;
 if(!esUuid(proyectoId)){res.status(400).json({message:'Proyecto inválido.'});return;}
 try{const r=await servicio.leerPreferencias(req.auth!.sub,req.auth!.organizacionId,proyectoId);
 if(!r){res.status(404).json({message:'Proyecto no disponible.'});return;}res.setHeader('Cache-Control','no-store');res.json(r);}
 catch(error){console.error('Error leyendo preferencias del mapa:',error);res.status(500).json({message:'No se pudo recuperar la configuración del mapa.'});}
};
const guardar:RequestHandler=async(req,res)=>{
 const {proyectoId}=req.params;const tipo=req.body?.tipo,valor=req.body?.valor;
 if(!esUuid(proyectoId)||!((tipo==='paneles'&&validarPaneles(valor))||(tipo==='nodos'&&validarNodos(valor)))){res.status(400).json({message:'La configuración del mapa no es válida.'});return;}
 try{const r=await servicio.guardarPreferencias(req.auth!.sub,req.auth!.organizacionId,proyectoId,tipo,valor);
 if(r==='no_encontrado'){res.status(404).json({message:'Proyecto no disponible.'});return;}
 if(r==='no_autorizado'){res.status(403).json({message:'Usuario no autorizado.'});return;}res.sendStatus(204);}
 catch(error){console.error('Error guardando preferencias del mapa:',error);res.status(500).json({message:'No se pudo guardar la configuración del mapa.'});}
};

return {listar,detalle,enlace,leer,guardar};
}
