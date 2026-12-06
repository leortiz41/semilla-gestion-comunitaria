import { databasePool } from '../../config/database.js';
import { crearServicioZonas, type RepositorioZonas } from './zonas.service.js';
import { crearControladoresZonas } from './zonas.controller.js';
import * as repo from './zonas.repository.js';

function obtenerPool() {
  if (!databasePool) throw new Error('La base de datos no está configurada.');
  return databasePool;
}
const persistencia: RepositorioZonas = {
  consultar: (org) => repo.consultarZonas(obtenerPool(), org),
  insertar: (org, nombre, descripcion) => repo.insertarZona(obtenerPool(), org, nombre, descripcion),
  actualizar: (org, id, nombre, descripcion) => repo.actualizarZona(obtenerPool(), org, id, nombre, descripcion),
  actualizarEstado: (org, id, activo) => repo.actualizarEstadoZona(obtenerPool(), org, id, activo),
};
export const servicioZonas = crearServicioZonas(persistencia);
export const controladoresZonas = crearControladoresZonas(servicioZonas);
