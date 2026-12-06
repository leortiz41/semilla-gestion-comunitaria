import type { RequestHandler } from 'express';
import type { ServicioZonas } from './zonas.service.js';
export function crearControladoresZonas(servicio: ServicioZonas) {
const listar: RequestHandler = async (req, res) => {
    try {
      if (!req.auth?.organizacionId) {
        res.status(401).json({ message: 'La sesión no contiene una organización válida.' });
        return;
      }

      const zonas = await servicio.listarZonas(req.auth.organizacionId);
      res.json({ zonas });
    } catch (error) {
      console.error('Error obteniendo zonas:', error);
      res.status(500).json({ message: 'No fue posible obtener las zonas.' });
    }
};
const crear: RequestHandler = async (req, res) => {
    const nombre = typeof req.body?.nombre === 'string' ? req.body.nombre.trim() : '';
    const descripcion = typeof req.body?.descripcion === 'string' ? req.body.descripcion : null;

    if (!req.auth?.organizacionId) {
      res.status(401).json({ message: 'La sesión no contiene una organización válida.' });
      return;
    }

    if (!nombre) {
      res.status(400).json({ message: 'El nombre de la zona es obligatorio.' });
      return;
    }

    if (nombre.length > 100) {
      res.status(400).json({ message: 'El nombre de la zona no puede superar 100 caracteres.' });
      return;
    }

    try {
      const zona = await servicio.crearZona(req.auth.organizacionId, { nombre, descripcion });
      res.status(201).json({ zona });
    } catch (error) {
      const codigo =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : null;

      if (codigo === '23505') {
        res.status(409).json({ message: 'Ya existe una zona con ese nombre en la organización.' });
        return;
      }

      console.error('Error creando zona:', error);
      res.status(500).json({ message: 'No fue posible crear la zona.' });
    }
};
const editar: RequestHandler = async (req, res) => {
    const zonaId = typeof req.params.id === 'string' ? req.params.id : null;
    const nombre = typeof req.body?.nombre === 'string' ? req.body.nombre.trim() : '';
    const descripcion = typeof req.body?.descripcion === 'string' ? req.body.descripcion : null;

    if (!req.auth?.organizacionId) {
      res.status(401).json({ message: 'La sesión no contiene una organización válida.' });
      return;
    }

    if (!zonaId) {
      res.status(400).json({ message: 'El identificador de la zona no es válido.' });
      return;
    }

    if (!nombre) {
      res.status(400).json({ message: 'El nombre de la zona es obligatorio.' });
      return;
    }

    if (nombre.length > 100) {
      res.status(400).json({ message: 'El nombre de la zona no puede superar 100 caracteres.' });
      return;
    }

    try {
      const zona = await servicio.editarZona(req.auth.organizacionId, zonaId, {
        nombre,
        descripcion,
      });

      if (!zona) {
        res.status(404).json({ message: 'La zona no existe en la organización activa.' });
        return;
      }

      res.json({ zona });
    } catch (error) {
      const codigo =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : null;

      if (codigo === '23505') {
        res.status(409).json({ message: 'Ya existe una zona con ese nombre en la organización.' });
        return;
      }

      console.error('Error editando zona:', error);
      res.status(500).json({ message: 'No fue posible editar la zona.' });
    }
};
const cambiarEstado: RequestHandler = async (req, res) => {
    const zonaId = typeof req.params.id === 'string' ? req.params.id : null;

    if (!req.auth?.organizacionId) {
      res.status(401).json({ message: 'La sesión no contiene una organización válida.' });
      return;
    }

    if (!zonaId) {
      res.status(400).json({ message: 'El identificador de la zona no es válido.' });
      return;
    }

    if (typeof req.body?.activo !== 'boolean') {
      res.status(400).json({ message: 'El estado de la zona debe ser verdadero o falso.' });
      return;
    }

    try {
      const zona = await servicio.cambiarEstadoZona(
        req.auth.organizacionId,
        zonaId,
        req.body.activo,
      );

      if (!zona) {
        res.status(404).json({ message: 'La zona no existe en la organización activa.' });
        return;
      }

      res.json({ zona });
    } catch (error) {
      console.error('Error cambiando estado de zona:', error);
      res.status(500).json({ message: 'No fue posible cambiar el estado de la zona.' });
    }
};

  return { listar, crear, editar, cambiarEstado };
}
