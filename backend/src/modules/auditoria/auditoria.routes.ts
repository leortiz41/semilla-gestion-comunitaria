import { Router } from 'express';
import { authenticateAccessToken,requirePermission,requireRole } from '../../middleware/auth.middleware.js';
import { crearControladoresAuditoria } from './auditoria.controller.js';
import { databasePool } from '../../config/database.js';
import * as servicio from './auditoria.service.js';
import type { CasosUsoAuditoria } from './auditoria.ports.js';
const db=databasePool;
const casos:CasosUsoAuditoria|null=db?{
 resumen:(org,filtros)=>servicio.resumen(db,org,filtros),
 eventos:(org,filtros)=>servicio.eventos(db,org,filtros),
 exportar:(org,filtros)=>servicio.exportar(db,org,filtros),
}:null;
const {listarResumen,listarEventos,exportarEventos}=crearControladoresAuditoria(casos);
export const auditoriaRouter=Router();
auditoriaRouter.use(authenticateAccessToken,requireRole('ADMINISTRADOR','COORDINADOR'),requirePermission('auditoria.ver'));
auditoriaRouter.get('/resumen',listarResumen);
auditoriaRouter.get('/eventos',listarEventos);
auditoriaRouter.get('/exportar.csv',exportarEventos);
