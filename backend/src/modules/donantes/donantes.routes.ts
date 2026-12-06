import { Router } from 'express';
import { authenticateAccessToken, requirePermission, requireRole } from '../../middleware/auth.middleware.js';
import * as composicion from './donantes.composition.js';
import type {RequestHandler} from 'express';

export function crearRouterDonantes(autenticacion:RequestHandler=authenticateAccessToken,controladores:ReturnType<typeof composicion.componerDonantes>=composicion){
const {
  crearCuentaAccesoDonante,
  actualizarAsignacionProyectoDonante,
  actualizarVisibilidadEvidenciaDonante,
  obtenerFichasDonantes,
  obtenerAdministracionDonantes,
  guardarFichaDonante,
  modificarEstadoDonante,
  guardarBrigadaDonante,
  listarProyectosAutorizadosDonante,
  obtenerMapaAutorizadoDonante,
  obtenerImpactoFamiliarAutorizado,
}=controladores;
const donantesRouter = Router();

// Consultas del portal: únicamente para donantes autorizados por middleware.
donantesRouter.get('/proyectos', autenticacion,
  requireRole('DONANTE'), requirePermission('proyectos.ver'), listarProyectosAutorizadosDonante);
donantesRouter.get('/mapa/proyectos/:proyectoId', autenticacion,
  requireRole('DONANTE'), requirePermission('proyectos.ver'), obtenerMapaAutorizadoDonante);
donantesRouter.get('/mapa/proyectos/:proyectoId/familias', autenticacion,
  requireRole('DONANTE'), requirePermission('proyectos.ver'), obtenerImpactoFamiliarAutorizado);

const administracionDonantes = Router();

administracionDonantes.use(
  autenticacion,
  requireRole('ADMINISTRADOR'),
  requirePermission('usuarios.gestionar'),
  requirePermission('proyectos.gestionar'),
  requirePermission('evidencias.gestionar'),
);

administracionDonantes.post('/cuentas', crearCuentaAccesoDonante);

administracionDonantes.get('/', obtenerAdministracionDonantes);

administracionDonantes.put('/proyectos/:proyectoId/donantes/:donanteId', actualizarAsignacionProyectoDonante);

administracionDonantes.put('/proyectos/:proyectoId/evidencias/:evidenciaId', actualizarVisibilidadEvidenciaDonante);

administracionDonantes.get('/fichas', obtenerFichasDonantes);

administracionDonantes.post('/fichas', guardarFichaDonante);

administracionDonantes.post('/fichas/:id/brigadas', guardarBrigadaDonante);
administracionDonantes.put('/fichas/:id/brigadas/:brigadaId', guardarBrigadaDonante);

administracionDonantes.put('/fichas/:id/estado', modificarEstadoDonante);
administracionDonantes.put('/fichas/:id/brigadas/:brigadaId/estado', modificarEstadoDonante);

donantesRouter.use('/administracion', administracionDonantes);

return donantesRouter;
}
export const donantesRouter=crearRouterDonantes();
