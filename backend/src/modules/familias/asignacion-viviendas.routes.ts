import {Router} from 'express';
import {authenticateAccessToken,requireRole,requirePermission} from '../../middleware/auth.middleware.js';
import {opciones,asignar} from './asignacion-viviendas.composition.js';
export const asignacionViviendasRouter = Router();
asignacionViviendasRouter.use(
  authenticateAccessToken,
  requireRole('ADMINISTRADOR', 'COORDINADOR'),
  requirePermission('comunidades.gestionar'),
  requirePermission('proyectos.gestionar'),
);

asignacionViviendasRouter.get('/opciones',opciones);
asignacionViviendasRouter.post('/asignar',asignar);
