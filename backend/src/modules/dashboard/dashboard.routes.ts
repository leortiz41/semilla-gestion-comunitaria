import {Router} from 'express';
import {authenticateAccessToken,requirePermission} from '../../middleware/auth.middleware.js';
import {resumen,estadisticas,filtros,leerPreferencias,guardarPreferencias} from './dashboard.composition.js';
export const dashboardRouter=Router();
dashboardRouter.get('/resumen', authenticateAccessToken, requirePermission('comunidades.ver'), resumen);
dashboardRouter.get('/estadisticas', authenticateAccessToken, requirePermission('proyectos.ver'), estadisticas);
dashboardRouter.get('/filtros', authenticateAccessToken, requirePermission('proyectos.ver'), filtros);
dashboardRouter.get('/preferencias', authenticateAccessToken, requirePermission('proyectos.ver'), leerPreferencias);
dashboardRouter.put('/preferencias', authenticateAccessToken, requirePermission('proyectos.ver'), guardarPreferencias);
