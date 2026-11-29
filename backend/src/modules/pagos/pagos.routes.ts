import { Router } from 'express';
import { authenticateAccessToken,requirePermission,requireRole } from '../../middleware/auth.middleware.js';
import { listarResumenPagos } from './pagos.controller.js';

export const pagosRouter = Router();
pagosRouter.use(authenticateAccessToken,requireRole('ADMINISTRADOR','COORDINADOR','CAMPO'),requirePermission('pagos.ver'));
pagosRouter.get('/resumen',listarResumenPagos);
