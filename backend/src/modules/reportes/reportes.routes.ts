import {Router} from 'express';
import type {Pool} from 'pg';
import {authenticateAccessToken,requirePermission,requireRole} from '../../middleware/auth.middleware.js';
import {crearControladorFinanciero} from './reportes-financieros.controller.js';
import {obtenerReporteFinanciero} from './reportes-financieros.service.js';

export function crearRouterReportes(db:Pool|null){
  const router=Router();
  router.get('/financieros',authenticateAccessToken,
    requireRole('ADMINISTRADOR','COORDINADOR'),
    requirePermission('pagos.ver'),requirePermission('pagos.gestionar'),
    requirePermission('proyectos.ver'),
    crearControladorFinanciero(db?id=>obtenerReporteFinanciero(db,id):null));
  return router;
}
