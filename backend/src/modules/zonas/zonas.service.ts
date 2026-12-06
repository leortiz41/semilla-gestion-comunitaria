import type { ZonaResumen, DatosZona } from './zonas.domain.js';

export type { ZonaResumen } from './zonas.domain.js';

export interface RepositorioZonas {
  consultar(organizacionId: string): Promise<ZonaResumen[]>;
  insertar(organizacionId: string, nombre: string, descripcion: string | null): Promise<ZonaResumen>;
  actualizar(organizacionId: string, zonaId: string, nombre: string, descripcion: string | null): Promise<ZonaResumen | null>;
  actualizarEstado(organizacionId: string, zonaId: string, activo: boolean): Promise<ZonaResumen | null>;
}

export function crearServicioZonas(repo: RepositorioZonas) {
  return {
    listarZonas: (organizacionId: string) => repo.consultar(organizacionId),
    crearZona: (organizacionId: string, datos: DatosZona) =>
      repo.insertar(organizacionId, datos.nombre.trim(), datos.descripcion?.trim() || null),
    editarZona: (organizacionId: string, zonaId: string, datos: DatosZona) =>
      repo.actualizar(organizacionId, zonaId, datos.nombre.trim(), datos.descripcion?.trim() || null),
    cambiarEstadoZona: (organizacionId: string, zonaId: string, activo: boolean) =>
      repo.actualizarEstado(organizacionId, zonaId, activo),
  };
}
export type ServicioZonas = ReturnType<typeof crearServicioZonas>;
