import {Router,raw,type RequestHandler} from 'express';
import {authenticateAccessToken,requirePermission,requireRole} from '../../middleware/auth.middleware.js';
import * as controladores from './documentos-familia.composition.js';
import type {crearControladoresDocumentosFamilia} from './documentos-familia.controller.js';
export {categoriasDocumentales} from './documentos-familia.domain.js';
export function crearRouterDocumentosFamilia(autenticacion:RequestHandler=authenticateAccessToken,ctrl:ReturnType<typeof crearControladoresDocumentosFamilia>=controladores){
 const {categorias,listar,descargar,revisar,cargar,retirar}=ctrl;
 const router=Router();
 router.use(autenticacion,requireRole('ADMINISTRADOR','COORDINADOR','CAMPO'),requirePermission('comunidades.ver'));
 const gestion=[requireRole('ADMINISTRADOR','COORDINADOR'),requirePermission('comunidades.gestionar')];
 router.get('/documentos/categorias',categorias);
 router.get('/:familiaId/documentos',listar);
 router.post('/:familiaId/documentos',...gestion,raw({type:['application/pdf','image/jpeg','image/png','image/webp'],limit:'10mb'}),cargar);
 router.get('/:familiaId/documentos/:documentoId/descarga',descargar);
 router.post('/:familiaId/documentos/:documentoId/revisar',...gestion,revisar);
 router.delete('/:familiaId/documentos/:documentoId',...gestion,retirar);
 return router;
}
export const documentosFamiliaRouter=crearRouterDocumentosFamilia();
