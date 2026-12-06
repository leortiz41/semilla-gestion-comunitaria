import type { CasosUsoUsuarios } from './usuarios.ports.js';
import type { RequestHandler } from 'express';


/** Controladores de consulta con los mismos mensajes HTTP y cache policy. */
export function crearControladoresUsuarios(casos: CasosUsoUsuarios | null) {
  const obtenerRolesUsuarios: RequestHandler = async (_req, res) => {
    try {
      if (!casos) {
        res.status(503).json({ message: 'El catálogo de roles no está disponible.' });
        return;
      }

      const rows = await casos.listarRolesDisponibles();
      res.json({ roles: rows });
    } catch (error) {
      console.error('Error consultando catálogo de roles:', error);
      res.status(500).json({ message: 'No fue posible consultar los roles.' });
    }
  };

  const obtenerCuentasUsuarios: RequestHandler = async (req, res) => {
      if (!casos) { res.status(503).json({ message: 'Gestión de cuentas no disponible.' }); return; }
      try {
        const rows = await casos.listarCuentasOrganizacion(req.auth!.organizacionId);
        res.set('Cache-Control', 'no-store');
        res.json({ cuentas: rows });
      } catch (error) {
        console.error('Error consultando cuentas de la organización:', error);
        res.status(500).json({ message: 'No fue posible consultar las cuentas.' });
      }
    };
  return { obtenerRolesUsuarios, obtenerCuentasUsuarios };
}
