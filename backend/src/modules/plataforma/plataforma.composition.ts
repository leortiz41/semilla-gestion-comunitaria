import {databasePool} from '../../config/database.js';
import type {Pool} from 'pg';
import * as repo from './plataforma.repository.js';
import type {PersistenciaPlataforma} from './plataforma.ports.js';
import {crearServicioPlataforma} from './plataforma.service.js';
import {crearControladoresPlataforma} from './plataforma.controller.js';
export function crearPersistenciaPlataforma(db:Pool):PersistenciaPlataforma{
 return {
  consultarSuperadministradorVigente:(usuarioId)=>repo.consultarSuperadministradorVigente(db,usuarioId),
  consultarDashboardPlataforma:()=>repo.consultarDashboardPlataforma(db),
  consultarOrganizacionesPlataforma:()=>repo.consultarOrganizacionesPlataforma(db),
 };
}
export function crearServicioPlataformaConPool(db:Pool|null){
 return crearServicioPlataforma(db?crearPersistenciaPlataforma(db):null);
}
export const {obtenerDashboardPlataforma,obtenerOrganizacionesPlataforma}=crearControladoresPlataforma(crearServicioPlataformaConPool(databasePool));
