import {Router} from 'express';
import {authenticateAccessToken,requireRole,requirePermission} from '../../middleware/auth.middleware.js';
import {consultar,actualizar} from './configuracion.composition.js';
import {controladoresPlantillas} from './plantillas.composition.js';
export const configuracionInstitucionalRouter=Router();
configuracionInstitucionalRouter.use(authenticateAccessToken);
const administrar=[requireRole('ADMINISTRADOR'),requirePermission('usuarios.gestionar')];
configuracionInstitucionalRouter.get('/',consultar);
configuracionInstitucionalRouter.put('/',...administrar,actualizar);

configuracionInstitucionalRouter.get('/plantillas',...administrar,controladoresPlantillas.listar);
configuracionInstitucionalRouter.get('/plantillas/:tipo/historial',...administrar,controladoresPlantillas.historial);
configuracionInstitucionalRouter.put('/plantillas/:tipo',...administrar,controladoresPlantillas.publicar);
