import type { RequestHandler } from 'express';
import { databasePool } from '../../config/database.js';
import { obtenerResumenFinanciero } from './pagos.service.js';

export const listarResumenPagos: RequestHandler = async (req, res) => {
  if (!databasePool) { res.status(503).json({message:'Base de datos no disponible.'}); return; }
  try {
    const resumen = await obtenerResumenFinanciero(databasePool, req.auth!.organizacionId);
    res.set('Cache-Control','no-store');
    res.json(resumen);
  } catch(error) {
    console.error('Error consultando resumen de pagos:',error);
    res.status(500).json({message:'No fue posible consultar la información financiera.'});
  }
};
