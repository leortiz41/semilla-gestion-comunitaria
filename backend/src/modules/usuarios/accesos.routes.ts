import {Router} from 'express';
import {authenticateAccessToken,requirePermission,requireRole} from '../../middleware/auth.middleware.js';
import * as c from './accesos.composition.js';
export const administracionAccesosRouter=Router();
administracionAccesosRouter.use(authenticateAccessToken,requireRole('ADMINISTRADOR'),requirePermission('usuarios.gestionar'));

administracionAccesosRouter.get('/configuracion',c.configuracion);
administracionAccesosRouter.put('/cuentas/:id/permisos',c.permisosCuenta);
administracionAccesosRouter.patch('/cuentas/:id/estado',c.estadoCuenta);
administracionAccesosRouter.put('/roles/:nombre/permisos',c.permisosRol);
