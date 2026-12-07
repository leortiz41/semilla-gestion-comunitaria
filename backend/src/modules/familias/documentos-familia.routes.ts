import {Router} from 'express';
import {authenticateAccessToken,requirePermission,requireRole} from '../../middleware/auth.middleware.js';
import {categorias,listar,descargar,revisar} from './documentos-familia.composition.js';
export {categoriasDocumentales} from './documentos-familia.domain.js';
export const documentosFamiliaRouter = Router();
documentosFamiliaRouter.use(
  authenticateAccessToken,
  requireRole('ADMINISTRADOR', 'COORDINADOR', 'CAMPO'),
  requirePermission('comunidades.ver'),
);
const revision = [
  requireRole('ADMINISTRADOR', 'COORDINADOR'),
  requirePermission('comunidades.gestionar'),
];


documentosFamiliaRouter.get('/documentos/categorias',categorias);
documentosFamiliaRouter.get('/:familiaId/documentos',listar);
documentosFamiliaRouter.get('/:familiaId/documentos/:documentoId/descarga',descargar);
documentosFamiliaRouter.post('/:familiaId/documentos/:documentoId/revisar',...revision,revisar);
