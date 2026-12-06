import {Router} from 'express';
import {authenticateAccessToken,requirePermission,requireRole} from '../../middleware/auth.middleware.js';
import {controladoresIntegrantes} from './integrantes-familia.composition.js';
import type {crearControladoresIntegrantes} from './integrantes-familia.controller.js';
export {datosIntegrante,validarIntegrante} from './integrantes-familia.domain.js';
import type {RequestHandler} from 'express';
export function crearRouterIntegrantesFamilia(autenticacion:RequestHandler=authenticateAccessToken,controladores:ReturnType<typeof crearControladoresIntegrantes>=controladoresIntegrantes){
const {listar,parentescos,grados,crearGrado,registrar,editar,salida}=controladores;
const integrantesFamiliaRouter = Router();
integrantesFamiliaRouter.use(
  autenticacion, requireRole('ADMINISTRADOR','COORDINADOR','CAMPO'),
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

return integrantesFamiliaRouter;
}
export const integrantesFamiliaRouter=crearRouterIntegrantesFamilia();
