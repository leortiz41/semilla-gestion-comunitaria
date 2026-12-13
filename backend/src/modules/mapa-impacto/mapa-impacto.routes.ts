import {Router} from 'express';
import {authenticateAccessToken,requirePermission} from '../../middleware/auth.middleware.js';
import {listar,detalle,enlace,leer,guardar} from './mapa-impacto.composition.js';
export const mapaImpactoRouter = Router();

// Primera etapa: exploración institucional, nunca editor de datos.
// El portal DONANTE tendrá una ruta independiente con visibilidad restringida.
mapaImpactoRouter.use(authenticateAccessToken, requirePermission('proyectos.ver'), (req, res, next) => {
  if (req.auth?.roles.some((rol) => rol === 'DONANTE' || rol === 'CONSULTA')) {
    res.status(403).json({ message: 'El mapa institucional no está disponible para el portal de donantes.' });
    return;
  }
  next();
});

mapaImpactoRouter.get('/proyectos',listar);
mapaImpactoRouter.get('/proyectos/:proyectoId',detalle);
mapaImpactoRouter.get('/proyectos/:proyectoId/evidencias/:evidenciaId/enlace',enlace);
mapaImpactoRouter.get('/proyectos/:proyectoId/preferencias',leer);
mapaImpactoRouter.patch('/proyectos/:proyectoId/preferencias',guardar);
