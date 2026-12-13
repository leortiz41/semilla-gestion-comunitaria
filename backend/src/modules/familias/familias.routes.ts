import { Router } from 'express';
import { authenticateAccessToken, requirePermission, requireRole } from '../../middleware/auth.middleware.js';
import * as composicion from './familias.composition.js';
import type {RequestHandler} from 'express';

export function crearRouterFamilias(autenticacion:RequestHandler=authenticateAccessToken,controladores:ReturnType<typeof composicion.componerFamilias>=composicion){
const {
  listarComunidadesPermitidas, listarExpedientesFamiliares,
  consultarExpedienteFamiliar, registrarFamilia, modificarFamilia, actualizarEstadoFamilia,
}=controladores;
const familiasRouter = Router();

// Datos personales: solo equipo interno, nunca DONANTE.
familiasRouter.use(
  autenticacion,
  requireRole('ADMINISTRADOR', 'COORDINADOR', 'CAMPO'),
  requirePermission('comunidades.ver'),
);
const gestion = [requireRole('ADMINISTRADOR', 'COORDINADOR'), requirePermission('comunidades.gestionar')];

familiasRouter.get('/comunidades', listarComunidadesPermitidas);
familiasRouter.get('/', listarExpedientesFamiliares);
familiasRouter.get('/:familiaId', consultarExpedienteFamiliar);
familiasRouter.post('/', ...gestion, registrarFamilia);
familiasRouter.put('/:familiaId', ...gestion, modificarFamilia);
familiasRouter.patch('/:familiaId/estado', ...gestion, actualizarEstadoFamilia);

return familiasRouter;
}
export const familiasRouter=crearRouterFamilias();
