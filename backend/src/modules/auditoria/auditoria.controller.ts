import type { RequestHandler } from 'express';
import type { CasosUsoAuditoria } from './auditoria.ports.js';
function controlador(servicio:CasosUsoAuditoria|null,tipo:'resumen'|'eventos'|'exportar'):RequestHandler{
 return async(req,res)=>{
 if(!servicio){res.status(503).json({message:'Auditoría no disponible.'});return;}
 try{
 const resultado=await servicio[tipo](req.auth!.organizacionId,req.query as Record<string,unknown>);
 res.set('Cache-Control','no-store');
 if(tipo==='exportar'){res.set('Content-Type','text/csv; charset=utf-8');res.set('Content-Disposition','attachment; filename="auditoria-semilla.csv"');res.send(resultado);}
 else res.json(resultado);
 }catch(error){
 if(error instanceof Error&&['RANGO','USUARIO','FILTRO'].includes(error.message)){res.status(400).json({message:'Filtros de auditoría no válidos.'});return;}
 console.error('Error consultando auditoría:',error);res.status(500).json({message:'No fue posible consultar la auditoría.'});
 }
 };
}
export function crearControladoresAuditoria(servicio:CasosUsoAuditoria|null){
 return {listarResumen:controlador(servicio,'resumen'),listarEventos:controlador(servicio,'eventos'),exportarEventos:controlador(servicio,'exportar')};
}
