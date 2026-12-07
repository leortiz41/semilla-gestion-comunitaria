import {Router} from 'express';
import {authenticateAccessToken,requireRole,requirePermission} from '../../middleware/auth.middleware.js';
import {consultar,actualizar} from './configuracion.composition.js';
export const configuracionInstitucionalRouter=Router();
configuracionInstitucionalRouter.use(authenticateAccessToken);
const administrar=[requireRole('ADMINISTRADOR'),requirePermission('usuarios.gestionar')];
configuracionInstitucionalRouter.get('/',consultar);
configuracionInstitucionalRouter.put('/',...administrar,actualizar);
