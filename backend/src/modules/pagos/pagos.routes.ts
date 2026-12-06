import { Router } from 'express';
import { authenticateAccessToken,requirePermission,requireRole } from '../../middleware/auth.middleware.js';
import { listarResumenPagos } from './pagos.composition.js';

import {listarHistorialPagos} from './pagos.composition.js';
export const pagosRouter = Router();
pagosRouter.use(authenticateAccessToken,requireRole('ADMINISTRADOR','COORDINADOR','CAMPO'),requirePermission('pagos.ver'));
pagosRouter.get('/resumen',listarResumenPagos);

pagosRouter.get('/historial',requireRole('ADMINISTRADOR','COORDINADOR'),requirePermission('pagos.gestionar'),listarHistorialPagos);
