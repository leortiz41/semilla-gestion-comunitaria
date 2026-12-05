import type {CasosUsoAccesosDonantes} from './donantes.ports.js';
import type { RequestHandler } from 'express';
import { esUuid } from '../../domain/expediente.js';
import { validarCorreoCuentaDonante } from './accesos-donantes.service.js';

export function crearControladoresAccesosDonantes(casos:CasosUsoAccesosDonantes|null){
const crearCuentaAccesoDonante: RequestHandler = async (req, res) => {
  const email = validarCorreoCuentaDonante(req.body?.email);
  if (!email) {
    res.status(400).json({ message: 'Ingresá un correo electrónico válido.' });
    return;
  }
  if (!casos) {
    res.status(503).json({ message: 'La administración de donantes no está disponible.' });
    return;
  }
  try {
    const resultado = await casos.crearCuentaDonante(email, req.auth!.sub, req.auth!.organizacionId);
    if (!resultado) {
      res.status(403).json({ message: 'Se requiere un administrador activo y el rol Donante habilitado.' });
      return;
    }
    res.set('Cache-Control', 'no-store');
    res.status(201).json(resultado);
  } catch (error) {
    if ((error as { code?: string }).code === '23505') {
      res.status(409).json({ message: 'Ya existe una cuenta con ese correo.' });
      return;
    }
    res.status(500).json({ message: 'No fue posible crear la cuenta de donante.' });
  }
};

const actualizarAsignacionProyectoDonante: RequestHandler = async (req, res) => {
  const { proyectoId, donanteId } = req.params;
  const asignado = req.body?.asignado;
  if (!esUuid(proyectoId) || !esUuid(donanteId) || typeof asignado !== 'boolean') {
    res.status(400).json({ message: 'Indicá un proyecto, un donante y el estado de acceso válidos.' });
    return;
  }
  if (!casos) {
    res.status(503).json({ message: 'La administración de donantes no está disponible.' });
    return;
  }
  try {
    const permitido = await casos.guardarAsignacionProyecto(proyectoId, donanteId, req.auth!.organizacionId, asignado,
    );
    if (!permitido) {
      res.status(404).json({ message: 'El proyecto o el donante no está disponible para esta operación.' });
      return;
    }
    res.sendStatus(204);
  } catch (error) {
    console.error('Error actualizando asignación de donante:', error);
    res.status(500).json({ message: 'No fue posible guardar el acceso.' });
  }
};

const actualizarVisibilidadEvidenciaDonante: RequestHandler = async (req, res) => {
  const { proyectoId, evidenciaId } = req.params;
  const compartida = req.body?.compartida;
  if (!esUuid(proyectoId) || !esUuid(evidenciaId) || typeof compartida !== 'boolean') {
    res.status(400).json({ message: 'Indicá una evidencia y un estado de publicación válidos.' });
    return;
  }
  if (!casos) {
    res.status(503).json({ message: 'La administración de donantes no está disponible.' });
    return;
  }
  try {
    const actualizado = await casos.publicarEvidenciaDonante(proyectoId, evidenciaId, req.auth!.organizacionId, compartida,
    );
    if (!actualizado) {
      res.status(404).json({ message: 'La evidencia no está disponible para esta operación.' });
      return;
    }
    res.sendStatus(204);
  } catch (error) {
    console.error('Error actualizando visibilidad de evidencia:', error);
    res.status(500).json({ message: 'No fue posible guardar la visibilidad.' });
  }
};

const obtenerFichasDonantes: RequestHandler = async (req, res) => {
  try {
    if (!casos) throw new Error('Base de datos no disponible');
    res.json(await casos.listarFichasDonantes(req.auth!.organizacionId));
  } catch {
    res.status(500).json({ message: 'No fue posible consultar las fichas.' });
  }
};

 return {crearCuentaAccesoDonante,actualizarAsignacionProyectoDonante,actualizarVisibilidadEvidenciaDonante,obtenerFichasDonantes};
}
