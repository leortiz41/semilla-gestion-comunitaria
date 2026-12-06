import type {CasosUsoPortalDonantes,ContextoPortalDonante} from './donantes.ports.js';
import type { RequestHandler } from 'express';
import { esUuid } from '../../domain/expediente.js';


function contextoDeSesion(req: Parameters<RequestHandler>[0]): ContextoPortalDonante | null {
  const acceso = req.auth;
  if (!acceso?.organizacionId) return null;
  return {
    usuarioId: acceso.sub, organizacionId: acceso.organizacionId,
    puedeVerEvidencias: acceso.permisos.includes('evidencias.ver'),
  };
}

export function crearControladoresPortalDonantes(casos:CasosUsoPortalDonantes|null){
const listarProyectosAutorizadosDonante: RequestHandler = async (req, res) => {
  const contexto = contextoDeSesion(req);
  if (!contexto) {
    res.status(401).json({ message: 'La sesión no contiene una organización válida.' });
    return;
  }
  if (!casos) {
    res.status(503).json({ message: 'El seguimiento de proyectos no está disponible.' });
    return;
  }
  try {
    const proyectos = await casos.listarProyectosPortal(contexto);
    res.json({ proyectos });
  } catch (error) {
    console.error('Error consultando seguimiento del donante:', error);
    res.status(500).json({ message: 'No fue posible consultar los proyectos autorizados.' });
  }
};

const obtenerMapaAutorizadoDonante: RequestHandler = async (req, res) => {
  const proyectoId = req.params.proyectoId;
  const contexto = contextoDeSesion(req);
  if (!esUuid(proyectoId)) {
    res.status(400).json({ message: 'Proyecto inválido.' });
    return;
  }
  if (!casos || !contexto) {
    res.status(503).json({ message: 'Mapa de avances no disponible.' });
    return;
  }
  try {
    const mapa = await casos.obtenerMapaPortal(proyectoId, contexto);
    if (!mapa) {
      res.status(404).json({ message: 'Proyecto no disponible para tu cuenta.' });
      return;
    }
    res.set('Cache-Control', 'no-store');
    res.json(mapa);
  } catch (error) {
    console.error('Error consultando mapa del donante:', error);
    res.status(500).json({ message: 'No fue posible consultar el mapa del donante.' });
  }
};

const obtenerImpactoFamiliarAutorizado: RequestHandler = async (req, res) => {
  const proyectoId = req.params.proyectoId;
  if (!esUuid(proyectoId)) {
    res.status(400).json({ message: 'Proyecto inválido.' });
    return;
  }
  try {
    if (!casos) {
      res.status(503).json({ message: 'Base de datos no disponible.' });
      return;
    }
    const contexto = contextoDeSesion(req);
    if (!contexto) {
      res.status(503).json({ message: 'Base de datos no disponible.' });
      return;
    }
    const brigadas = await casos.obtenerImpactoFamiliarPortal(proyectoId, contexto);
    // No exponer identificaciones, direcciones, miembros ni documentos de las familias.
    res.set('Cache-Control', 'no-store');
    res.json({ brigadas });
  } catch (error) {
    console.error('Error consultando resumen de familias de brigada:', error);
    res.status(500).json({ message: 'No fue posible consultar el impacto familiar.' });
  }
};

 return {listarProyectosAutorizadosDonante,obtenerMapaAutorizadoDonante,obtenerImpactoFamiliarAutorizado};
}
