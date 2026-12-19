import type { ActividadOffline, DatosBorrador } from './boveda.ts';
import type { UsuarioSesion } from '../../lib/api.ts';

export function puedePrepararTrabajoOffline(usuario: UsuarioSesion | null): boolean {
  return !!usuario && !usuario.debeCambiarContrasena && usuario.roles.includes('CAMPO') &&
    !usuario.roles.some(r => ['DONANTE', 'CONSULTA', 'SUPERADMINISTRADOR'].includes(r)) &&
    ['proyectos.ver', 'actividades.avance.gestionar'].every(p => usuario.permisos.includes(p));
}

export function construirBorrador(actividad: ActividadOffline, campos: { fecha: string; valor: string; descripcion: string; observaciones: string }, claveIdempotencia: string): DatosBorrador {
  const valor = Number(campos.valor);
  const cuantitativa = actividad.metaCantidad !== null;
  const descripcion = campos.descripcion.trim();
  const observaciones = campos.observaciones.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(campos.fecha) || !campos.valor.trim() ||
      !Number.isFinite(valor) || !descripcion || descripcion.length > 3000 || observaciones.length > 3000 ||
      (cuantitativa ? valor <= 0 || !/^\d{1,11}(?:\.\d{1,3})?$/.test(String(valor)) :
        valor < 0 || valor > 100 || !observaciones || !/^(?:\d{1,2}|100)(?:\.\d{1,2})?$/.test(String(valor)))) {
    throw new Error('Completá fecha, descripción y valor válido; el porcentaje requiere justificación.');
  }
  return { claveIdempotencia, fecha: campos.fecha, descripcion, observaciones: observaciones || null,
    porcentajeAvance: cuantitativa ? null : valor, cantidadReportada: cuantitativa ? valor : null };
}

import type { BorradorOffline, TrabajoOffline } from './boveda.ts';
/** Cada confirmación se persiste antes de enviar la siguiente. Nunca reemplaza el UUID original. */
export async function procesarPendientes(
  jornada: TrabajoOffline,
  asignadas: ReadonlySet<string>,
  enviar: (borrador: BorradorOffline) => Promise<{ id: string }>,
  persistir: (jornada: TrabajoOffline) => Promise<void>,
  requiereRevision: (error: unknown) => boolean,
): Promise<{ revisionPendiente: boolean }> {
  let actual = jornada;
  for (const b of jornada.borradores.filter(x => x.estado === 'PENDIENTE')) {
    let resultado: Partial<BorradorOffline>;
    if (!asignadas.has(b.actividadId)) resultado = { estado: 'REVISAR' };
    else {
      try {
        const respuesta = await enviar(b);
        if (!respuesta?.id) throw new Error('El servidor no confirmó el avance; el borrador sigue pendiente.');
        resultado = { estado: 'SINCRONIZADO', servidorId: respuesta.id };
      } catch (e) {
        if (!requiereRevision(e)) throw e;
        resultado = { estado: 'REVISAR' };
      }
    }
    actual = { ...actual, borradores: actual.borradores.map(x => x.datos.claveIdempotencia === b.datos.claveIdempotencia ? { ...x, ...resultado } : x) };
    await persistir(actual);
    if (resultado.estado === 'REVISAR') return { revisionPendiente: true };
  }
  return { revisionPendiente: false };
}
