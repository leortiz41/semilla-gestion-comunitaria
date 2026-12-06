import { Router } from 'express';
import { authenticateAccessToken, requirePermission, requireRole } from '../../middleware/auth.middleware.js';
import * as composicion from './familias.composition.js';
import type {RequestHandler} from 'express';

export function crearRouterAsignacionesFamilia(autenticacion:RequestHandler=authenticateAccessToken,controladores:ReturnType<typeof composicion.componerFamilias>=composicion){
const { consultarBrigadasFamiliares, actualizarBrigadaFamiliar }=controladores;
const asignacionesFamiliasRouter = Router();
asignacionesFamiliasRouter.use(
  autenticacion,
  requireRole('ADMINISTRADOR', 'COORDINADOR', 'CAMPO'),
  requirePermission('comunidades.ver'),
);

asignacionesFamiliasRouter.get('/:familiaId/perfiles/:perfilId/brigadas', consultarBrigadasFamiliares);
asignacionesFamiliasRouter.put(
  '/:familiaId/perfiles/:perfilId/brigada',
  requireRole('ADMINISTRADOR', 'COORDINADOR'),
  requirePermission('comunidades.gestionar'),
  actualizarBrigadaFamiliar,
);

return asignacionesFamiliasRouter;
}
export const asignacionesFamiliasRouter=crearRouterAsignacionesFamilia();
