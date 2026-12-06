import { Router } from 'express';
import { authenticateAccessToken, requirePermission, requireRole } from '../../middleware/auth.middleware.js';
import * as composicion from './familias.composition.js';
import type {RequestHandler} from 'express';

export function crearRouterPerfilesFamilia(autenticacion:RequestHandler=authenticateAccessToken,controladores:ReturnType<typeof composicion.componerFamilias>=composicion){
const {
  listarProyectosElegibles, listarEvaluacionesFamiliares,
  guardarEvaluacionFamiliar, revisarEvaluacionFamiliar,
}=controladores;
const perfilesFamiliaRouter = Router();
perfilesFamiliaRouter.use(
  autenticacion, requireRole('ADMINISTRADOR', 'COORDINADOR', 'CAMPO'),
  requirePermission('comunidades.ver'),
);
const editar = [requireRole('ADMINISTRADOR', 'COORDINADOR'), requirePermission('comunidades.gestionar')];

perfilesFamiliaRouter.get('/opciones/proyectos', listarProyectosElegibles);
perfilesFamiliaRouter.get('/:familiaId/perfiles', listarEvaluacionesFamiliares);
perfilesFamiliaRouter.put('/:familiaId/perfiles/:proyectoId', ...editar, guardarEvaluacionFamiliar);
perfilesFamiliaRouter.post('/:familiaId/perfiles/:perfilId/revisar', ...editar, revisarEvaluacionFamiliar);

return perfilesFamiliaRouter;
}
export const perfilesFamiliaRouter=crearRouterPerfilesFamilia();
