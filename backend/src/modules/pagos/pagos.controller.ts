import type {CasosUsoPagos} from './pagos.ports.js';
import type { RequestHandler } from 'express';
import { esUuid } from '../../domain/expediente.js';


export function crearControladoresPagos(casos:CasosUsoPagos|null){
 const listarResumenPagos: RequestHandler = async (req, res) => {
   if (!casos) { res.status(503).json({message:'Base de datos no disponible.'}); return; }
   try {
     const resumen = await casos.obtenerResumenFinanciero(req.auth!.organizacionId);
     res.set('Cache-Control','no-store');
     res.json(resumen);
   } catch(error) {
     console.error('Error consultando resumen de pagos:',error);
     res.status(500).json({message:'No fue posible consultar la información financiera.'});
   }
 };
 const verSolicitud: RequestHandler = async (req,res) => {
   res.set('Cache-Control','private, no-store');
   const id=req.params.id;
   if (typeof id!=='string'||!esUuid(id)) {res.status(400).json({message:'Identificador de solicitud inválido.'});return;}
   if (!casos) {res.status(503).json({message:'Base de datos no disponible.'});return;}
   try {
     const detalle=await casos.obtenerDetalleSolicitud(req.auth!,id);
     if (!detalle) {res.status(404).json({message:'La solicitud ya no está disponible para tu cuenta.'});return;}
     res.json(detalle);
   } catch(error) {
     console.error('Error consultando solicitud de pago:',error);
     res.status(500).json({message:'No fue posible consultar la solicitud de pago.'});
   }
 };
 return {listarResumenPagos,verSolicitud};
}
