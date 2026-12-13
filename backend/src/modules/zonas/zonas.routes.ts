import { Router } from 'express';
import { authenticateAccessToken, requirePermission } from '../../middleware/auth.middleware.js';
import { controladoresZonas } from './zonas.composition.js';
export const zonasRouter = Router();
zonasRouter.get('/', authenticateAccessToken, requirePermission('comunidades.ver'), controladoresZonas.listar);
zonasRouter.post('/', authenticateAccessToken, requirePermission('comunidades.gestionar'), controladoresZonas.crear);
zonasRouter.patch('/:id', authenticateAccessToken, requirePermission('comunidades.gestionar'), controladoresZonas.editar);
zonasRouter.patch('/:id/estado', authenticateAccessToken, requirePermission('comunidades.gestionar'), controladoresZonas.cambiarEstado);
