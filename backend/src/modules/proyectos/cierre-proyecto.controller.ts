import type { CasosUsoCierreProyecto } from './proyectos.ports.js';
import type { RequestHandler } from 'express';
import { esUuid } from '../../domain/expediente.js';

/** Adaptadores HTTP: no acceden a SQL ni implementan las reglas de cierre. */
export function crearControladoresCierreProyecto(casos:CasosUsoCierreProyecto|null){
  const obtenerEstadoCierre: RequestHandler = async (req, res) => {
    const { proyectoId } = req.params;
    if (!esUuid(proyectoId)) { res.status(400).json({ message: 'Proyecto no válido.' }); return; }
    try {
      if (!casos) throw new Error('Base de datos no disponible');
      const estado = await casos.consultarEstadoCierre(proyectoId, req.auth!.organizacionId);
      if (!estado) { res.status(404).json({ message: 'Proyecto no encontrado.' }); return; }
      res.json({ ...estado, puedeReabrir: req.auth!.roles.includes('ADMINISTRADOR') });
    } catch (error) {
      console.error('Error consultando cierre:', error);
      res.status(500).json({ message: 'No fue posible consultar el cierre del proyecto.' });
    }
  };

  const confirmarFinalizacionProyecto: RequestHandler = async (req, res) => {
    const { proyectoId } = req.params;
    if (!esUuid(proyectoId) ||
        req.body?.evidenciasRevisadas !== true || req.body?.recursosRevisados !== true) {
      res.status(400).json({ message: 'Confirmá la revisión de evidencias y recursos.' }); return;
    }
    if (!req.auth!.roles.some((rol) => rol === 'COORDINADOR' || rol === 'ADMINISTRADOR')) {
      res.status(403).json({ message: 'El cierre requiere coordinación o administración.' }); return;
    }
    try {
      if (!casos) throw new Error('Base de datos no disponible');
      const resultado = await casos.ejecutarFinalizacionProyecto({
        proyectoId, organizacionId: req.auth!.organizacionId, usuarioId: req.auth!.sub,
        evidenciasRevisadas: true, recursosRevisados: true,
      });
      if (resultado.tipo !== 'OK') {
        res.status(resultado.tipo === 'NO_ENCONTRADO' ? 404 : 409).json({
          message: resultado.tipo === 'INCOMPLETO'
            ? 'No se puede finalizar: verificá las metas, los avances pendientes y las evidencias por actividad.'
            : 'Este proyecto no está disponible para finalizar.',
          ...(resultado.tipo === 'INCOMPLETO' ? { revision: resultado.revision } : {}),
        });
        return;
      }
      res.sendStatus(204);
    } catch (error) {
      console.error('Error finalizando proyecto:', error);
      res.status(500).json({ message: 'No fue posible finalizar el proyecto.' });
    }
  };

  const confirmarReaperturaProyecto: RequestHandler = async (req, res) => {
    const { proyectoId } = req.params;
    const motivo = typeof req.body?.motivo === 'string' ? req.body.motivo.trim() : '';
    if (!esUuid(proyectoId) || motivo.length < 10 || motivo.length > 3000) {
      res.status(400).json({ message: 'Indica un motivo de reapertura de al menos 10 caracteres.' }); return;
    }
    if (!req.auth!.roles.includes('ADMINISTRADOR')) {
      res.status(403).json({ message: 'La reapertura requiere un administrador.' }); return;
    }
    try {
      if (!casos) throw new Error('Base de datos no disponible');
      const resultado = await casos.ejecutarReaperturaProyecto({
        proyectoId, organizacionId: req.auth!.organizacionId, usuarioId: req.auth!.sub, motivo,
      });
      if (resultado !== 'OK') {
        res.status(resultado === 'NO_ENCONTRADO' ? 404 : 409)
          .json({ message: 'El proyecto no existe o no está finalizado.' }); return;
      }
      res.sendStatus(204);
    } catch (error) {
      console.error('Error reabriendo proyecto:', error);
      res.status(500).json({ message: 'No fue posible reabrir el proyecto.' });
    }
  };
  return {obtenerEstadoCierre,confirmarFinalizacionProyecto,confirmarReaperturaProyecto};
}
