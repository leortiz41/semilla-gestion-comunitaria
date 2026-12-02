import {Router} from 'express';
import {authenticateAccessToken,requirePermission,requireRole} from '../../middleware/auth.middleware.js';
import {listar,parentescos,grados,crearGrado,registrar,editar,salida} from './integrantes-familia.controller.js';
export {datosIntegrante,validarIntegrante} from './integrantes-familia.domain.js';
export const integrantesFamiliaRouter = Router();
integrantesFamiliaRouter.use(
  authenticateAccessToken, requireRole('ADMINISTRADOR','COORDINADOR','CAMPO'),
  requirePermission('comunidades.ver'),
);
const gestion = [requireRole('ADMINISTRADOR','COORDINADOR'), requirePermission('comunidades.gestionar')];

integrantesFamiliaRouter.get('/:familiaId/integrantes',listar);
integrantesFamiliaRouter.get('/catalogos/parentescos',parentescos);
integrantesFamiliaRouter.get('/catalogos/grados-estudio',grados);
integrantesFamiliaRouter.post('/catalogos/grados-estudio',...gestion,crearGrado);
integrantesFamiliaRouter.post('/:familiaId/integrantes',...gestion,registrar);
integrantesFamiliaRouter.put('/:familiaId/integrantes/:miembroId',...gestion,editar);
integrantesFamiliaRouter.post('/:familiaId/integrantes/:miembroId/salida',...gestion,salida);
