import {busquedaRouter} from './modules/busqueda/busqueda.routes.js';
import 'dotenv/config';
import { registrarErrorHTTP } from './infrastructure/observability/sentry.js';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { origenesPermitidos, origenPermitido } from './security/origenes.js';
import { databasePool, checkDatabaseConnection } from './config/database.js';
import { crearHealthRouter } from './modules/health/health.routes.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { perfilRouter } from './modules/perfil/perfil.routes.js';
import { comunidadesRouter } from './modules/comunidades/comunidades.routes.js';
import { familiasRouter } from './modules/familias/familias.routes.js';
import { asignacionesFamiliasRouter } from './modules/familias/asignaciones-familias.routes.js';
import { asignacionViviendasRouter } from './modules/familias/asignacion-viviendas.routes.js';
import { documentosFamiliaRouter } from './modules/familias/documentos-familia.routes.js';
import { perfilesFamiliaRouter } from './modules/familias/perfiles-familia.routes.js';
import { integrantesFamiliaRouter } from './modules/familias/integrantes-familia.routes.js';
import { dashboardRouter } from './modules/dashboard/dashboard.routes.js';
import { donantesRouter } from './modules/donantes/donantes.routes.js';
import { zonasRouter } from './modules/zonas/zonas.routes.js';
import { usuariosRouter } from './modules/usuarios/usuarios.routes.js';
import { auditoriaRouter } from './modules/auditoria/auditoria.routes.js';
import { configuracionInstitucionalRouter } from './modules/configuracion/configuracion.routes.js';
import { administracionAccesosRouter } from './modules/usuarios/accesos.routes.js';
import { crearRouterProyectos } from './modules/proyectos/proyectos.routes.js';
import { proveedoresRouter } from './modules/proveedores/proveedores.routes.js';
import { crearRouterReportes } from './modules/reportes/reportes.routes.js';
import { pagosRouter } from './modules/pagos/pagos.routes.js';
import { gestorContratosRouter } from './modules/contratos/contratos.routes.js';
import { crearRouterPagosOperaciones } from './modules/pagos/pagos-operaciones.routes.js';
import { componerPagos } from './modules/pagos/pagos.composition.js';
import { crearRouterInternas } from './modules/notificaciones/internas.routes.js';
import { registrarRevisionPago, registrarNuevaSolicitudPago, registrarEventoAvance, registrarEventoProyecto } from './modules/notificaciones/internas.repository.js';
import { crearRouterAdministracionNotificaciones } from './modules/notificaciones/administracion.routes.js';
import { crearRouterVinculaciones } from './modules/notificaciones/vinculaciones.routes.js';
import { iniciarWorkerVencimientos } from './modules/notificaciones/vencimientos.worker.js';
import { iniciarWorkerTelegram } from './modules/notificaciones/notificaciones.worker.js';
import { enviarTelegram } from './infrastructure/notifications/telegram.service.js';
import { encolarPagoAprobado } from './modules/notificaciones/notificaciones.repository.js';
import { mapaImpactoRouter } from './modules/mapa-impacto/mapa-impacto.routes.js';
import { plataformaRouter } from './modules/plataforma/plataforma.routes.js';
import { inicializacionSuperadministradorRouter } from './modules/plataforma/inicializacion.routes.js';

const app = express();
const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? '0.0.0.0';

app.set('trust proxy', 1);
app.use(helmet());
const produccion = process.env.NODE_ENV === 'production';
const origenes = origenesPermitidos(process.env.FRONTEND_URL, produccion);
app.use(cors({
  origin: (origen, callback) => callback(null, origenPermitido(origen, origenes)),
  credentials: true,
}));
// CORS no impide por sí solo que una solicitud simple produzca efectos.
app.use('/api/auth', (req, res, next) => {
  if (req.method === 'POST' && !origenPermitido(req.get('Origin'), origenes)) {
    res.status(403).json({ message: 'Origen no autorizado.' }); return;
  }
  res.set('Cache-Control', 'no-store');
  next();
});
app.use(express.json({ limit: '1mb' }));

app.use('/api/auth', authRouter);
app.use('/api/perfil', perfilRouter);
app.use('/api/notificaciones/internas', crearRouterInternas(databasePool));
app.use('/api/notificaciones/administracion', crearRouterAdministracionNotificaciones(databasePool));
app.use('/api/notificaciones', crearRouterVinculaciones(databasePool,enviarTelegram));
app.use('/api/inicializacion-superadministrador', inicializacionSuperadministradorRouter);
app.use('/api/busqueda',busquedaRouter);
app.use('/api/comunidades', comunidadesRouter);
app.use('/api/familias/viviendas', asignacionViviendasRouter);
app.use('/api/familias', asignacionesFamiliasRouter);
app.use('/api/familias', documentosFamiliaRouter);
app.use('/api/familias', integrantesFamiliaRouter);
app.use('/api/familias', perfilesFamiliaRouter);
app.use('/api/familias', familiasRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/zonas', zonasRouter);
app.use('/api/usuarios/administracion', administracionAccesosRouter);
app.use('/api/usuarios', usuariosRouter);
app.use('/api/auditoria', auditoriaRouter);
app.use('/api/configuracion-institucional', configuracionInstitucionalRouter);
app.use('/api/plataforma', plataformaRouter);
app.use('/api/donantes', donantesRouter);
app.use('/api/proyectos', crearRouterProyectos(
  process.env.NOTIFICACIONES_INTERNAS_ENABLED === 'true' ? registrarEventoAvance : undefined,
  process.env.NOTIFICACIONES_INTERNAS_ENABLED === 'true' ? registrarEventoProyecto : undefined));
app.use('/api/proveedores', proveedoresRouter);
app.use('/api/pagos/gestor-contratos', gestorContratosRouter);
app.use('/api/pagos', crearRouterPagosOperaciones(undefined, componerPagos(databasePool, undefined,
  process.env.NOTIFICACIONES_OUTBOX_ENABLED === 'true' ? encolarPagoAprobado : undefined,
  process.env.NOTIFICACIONES_INTERNAS_ENABLED === 'true' ? registrarRevisionPago : undefined,
  process.env.NOTIFICACIONES_INTERNAS_ENABLED === 'true' ? registrarNuevaSolicitudPago : undefined)));
app.use('/api/pagos', pagosRouter);
app.use('/api/reportes', crearRouterReportes(databasePool));
app.use('/api/mapa-impacto', mapaImpactoRouter);

app.use(crearHealthRouter(checkDatabaseConnection));

app.get('/', (_req, res) => {
  res.json({
    name: 'Semilla API',
    slogan: 'Recursos que generan desarrollo',
    health: '/api/health',
    auth: '/api/auth',
    comunidades: '/api/comunidades',
    dashboard: '/api/dashboard',
    zonas: '/api/zonas',
  });
});

// No exponer stack traces ni contenido recibido al rechazar cuerpos inválidos.
const manejarErrorHTTP: express.ErrorRequestHandler = (error, _req, res, next) => {
  const status = error?.status === 413 ? 413 : error?.status === 400 ? 400 : 500;
  registrarErrorHTTP(status);
  if (res.headersSent) { next(error); return; }
  res.status(status).json({ message: status === 413 ? 'Solicitud demasiado grande.' :
    status === 400 ? 'Solicitud inválida.' : 'No fue posible completar la solicitud.' });
};
app.use(manejarErrorHTTP);

app.listen(port, host, () => {
  console.log(`Semilla API ejecutándose en http://${host}:${port}`);
  if(databasePool && process.env.NOTIFICACIONES_INTERNAS_ENABLED==='true' && process.env.NOTIFICACIONES_VENCIMIENTOS_ENABLED==='true'){
    iniciarWorkerVencimientos(databasePool);
  }
  if(databasePool && process.env.NOTIFICACIONES_OUTBOX_ENABLED==='true' && process.env.TELEGRAM_WORKER_ENABLED==='true' && process.env.TELEGRAM_ENABLED==='true' && process.env.TELEGRAM_BOT_TOKEN?.trim()){
    iniciarWorkerTelegram(databasePool,enviarTelegram);
  }
});
