import { Router } from 'express';
import { authenticateAccessToken, requirePermission, requireRole } from '../../middleware/auth.middleware.js';
import { crearControladoresAdministracionDonantes } from './administracion-donantes.controller.js';
import * as servicio1 from './administracion-donantes.service.js';
import { crearControladoresBrigadas } from './brigadas.controller.js';
import * as servicio2 from './brigadas.service.js';
import { crearControladoresAccesosDonantes } from './accesos-donantes.controller.js';
import * as servicio0 from './accesos-donantes.service.js';
import { crearControladoresPortalDonantes } from './portal-donantes.controller.js';
import * as servicio3 from './portal-donantes.service.js';

import { databasePool } from '../../config/database.js';
const db=databasePool;
const {crearCuentaAccesoDonante,actualizarAsignacionProyectoDonante,actualizarVisibilidadEvidenciaDonante,obtenerFichasDonantes}=crearControladoresAccesosDonantes(db?{
 crearCuentaDonante:(...args)=>servicio0.crearCuentaDonante(db,...args),
 guardarAsignacionProyecto:(...args)=>servicio0.guardarAsignacionProyecto(db,...args),
 publicarEvidenciaDonante:(...args)=>servicio0.publicarEvidenciaDonante(db,...args),
 listarFichasDonantes:(...args)=>servicio0.listarFichasDonantes(db,...args),
}:null);
const {obtenerAdministracionDonantes,guardarFichaDonante,modificarEstadoDonante}=crearControladoresAdministracionDonantes(db?{
 listarAccesosDonantes:(...args)=>servicio1.listarAccesosDonantes(db,...args),
 crearFichaDonante:(...args)=>servicio1.crearFichaDonante(db,...args),
 actualizarEstadoDonante:(...args)=>servicio1.actualizarEstadoDonante(db,...args),
}:null);
const {guardarBrigadaDonante}=crearControladoresBrigadas(db?{
 guardarBrigada:(...args)=>servicio2.guardarBrigada(db,...args),
}:null);
const {listarProyectosAutorizadosDonante,obtenerMapaAutorizadoDonante,obtenerImpactoFamiliarAutorizado}=crearControladoresPortalDonantes(db?{
 listarProyectosPortal:(...args)=>servicio3.listarProyectosPortal(db,...args),
 obtenerMapaPortal:(...args)=>servicio3.obtenerMapaPortal(db,...args),
 obtenerImpactoFamiliarPortal:(...args)=>servicio3.obtenerImpactoFamiliarPortal(db,...args),
}:null);

export const donantesRouter = Router();

// Consultas del portal: únicamente para donantes autorizados por middleware.
donantesRouter.get('/proyectos', authenticateAccessToken,
  requireRole('DONANTE'), requirePermission('proyectos.ver'), listarProyectosAutorizadosDonante);
donantesRouter.get('/mapa/proyectos/:proyectoId', authenticateAccessToken,
  requireRole('DONANTE'), requirePermission('proyectos.ver'), obtenerMapaAutorizadoDonante);
donantesRouter.get('/mapa/proyectos/:proyectoId/familias', authenticateAccessToken,
  requireRole('DONANTE'), requirePermission('proyectos.ver'), obtenerImpactoFamiliarAutorizado);

const administracionDonantes = Router();

administracionDonantes.use(
  authenticateAccessToken,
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
