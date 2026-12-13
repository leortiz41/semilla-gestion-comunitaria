import {Router} from 'express';
import {authenticateAccessToken,requireRole,requirePermission} from '../../middleware/auth.middleware.js';
import {controladoresContratos as c} from './contratos.composition.js';
export const gestorContratosRouter = Router();
gestorContratosRouter.use(
  authenticateAccessToken,
  requireRole('ADMINISTRADOR', 'COORDINADOR', 'CAMPO'),
  requirePermission('pagos.ver'),
);
const escribir = [requireRole('ADMINISTRADOR', 'COORDINADOR'), requirePermission('pagos.gestionar')];
gestorContratosRouter.get('/opciones',c.opciones);
gestorContratosRouter.get('/plantillas',c.plantillas);
gestorContratosRouter.post('/plantillas',...escribir,c.crearPlantilla);
gestorContratosRouter.put('/plantillas/:id',...escribir,c.editarPlantilla);
gestorContratosRouter.get('/documentos',c.documentos);
gestorContratosRouter.post('/documentos',...escribir,c.crearDocumento);
gestorContratosRouter.put('/documentos/:id',...escribir,c.editarDocumento);
