import { Router } from 'express';
import { authenticateAccessToken, requirePermission } from '../../middleware/auth.middleware.js';
import { listar, crear, editar, cambiarEstado } from './zonas.controller.js';
export const zonasRouter = Router();
zonasRouter.get('/', authenticateAccessToken, requirePermission('comunidades.ver'), listar);
zonasRouter.post('/', authenticateAccessToken, requirePermission('comunidades.gestionar'), crear);
zonasRouter.patch('/:id', authenticateAccessToken, requirePermission('comunidades.gestionar'), editar);
zonasRouter.patch('/:id/estado', authenticateAccessToken, requirePermission('comunidades.gestionar'), cambiarEstado);
