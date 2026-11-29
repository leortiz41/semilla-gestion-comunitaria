import { Router } from 'express';
import { authenticateAccessToken,requirePermission,requireRole } from '../../middleware/auth.middleware.js';
import { listarResumen,listarEventos,exportarEventos } from './auditoria.controller.js';
export const auditoriaRouter=Router();
auditoriaRouter.use(authenticateAccessToken,requireRole('ADMINISTRADOR','COORDINADOR'),requirePermission('auditoria.ver'));
auditoriaRouter.get('/resumen',listarResumen);
auditoriaRouter.get('/eventos',listarEventos);
auditoriaRouter.get('/exportar.csv',exportarEventos);
