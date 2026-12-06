import type { CasosUsoConsultasProyectos } from './proyectos.ports.js';
import type { RequestHandler } from 'express';

/** Controladores HTTP de consulta: sin SQL ni reglas de persistencia. */
export function crearControladoresConsultasProyectos(casos:CasosUsoConsultasProyectos|null){
  const listarAvancesPendientesRevision: RequestHandler = async (req, res) => {
    try {
      if (!casos) throw new Error('Base de datos no disponible');
      const rows = await casos.obtenerRevisionPendienteInstitucional(req.auth!.organizacionId, req.auth!.sub,
      );
      res.json({ pendientes: rows });
    } catch (error) {
      console.error('Error consultando avances pendientes:', error);
      res.status(500).json({ message: 'No fue posible consultar los avances pendientes.' });
    }
  };

  const listarCatalogoProyectos: RequestHandler = async (req, res) => {
    try {
      if (!casos) throw new Error('Base de datos no disponible');
      const catalogo = await casos.obtenerCatalogoInstitucional(req.auth!.organizacionId);
      res.json(catalogo);
    } catch (error) {
      console.error('Error consultando proyectos:', error);
      res.status(500).json({ message: 'No fue posible consultar los proyectos.' });
    }
  };
  return {listarAvancesPendientesRevision,listarCatalogoProyectos};
}
