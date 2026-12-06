import type {Pool} from 'pg';
import {databasePool} from '../../config/database.js';
import {crearServicioComunidades,type RepositorioComunidades} from './comunidades.service.js';
import * as repo from './comunidades.repository.js';
import * as vision from './vision-desarrollo.repository.js';
export function componerServicioComunidades(pool:Pool|null=databasePool) {
 function db(){if(!pool)throw new Error('La base de datos no está configurada.');return pool;}
 const persistencia:RepositorioComunidades={
  consultarComunidadesPorOrganizacion:(org)=>repo.consultarComunidadesPorOrganizacion(db(),org),
  insertarComunidadBasica:async(org,datos)=>(await repo.insertarComunidadBasica(db(),org,datos)).rows[0]??null,
  actualizarComunidadBasica:async(org,id,datos)=>(await repo.actualizarComunidadBasica(db(),org,id,datos)).rows[0]??null,
  actualizarEstadoComunidad:async(org,id,activo)=>(await repo.actualizarEstadoComunidad(db(),org,id,activo)).rows[0]??null,
  consultarDiagnosticoPoblacion:async(org,id)=>(await repo.consultarDiagnosticoPoblacion(db(),org,id)).rows[0],
  actualizarDiagnosticoPoblacion:async(org,id,datos)=>(await repo.actualizarDiagnosticoPoblacion(db(),org,id,datos)).rows[0]??null,
  consultarVisionesDesarrollo:(org,id)=>vision.consultarVisionesDesarrollo(db(),org,id),
  persistirVisionDesarrollo:(org,id,datos,usuario,metas,revision)=>vision.persistirVisionDesarrollo(db(),org,id,datos,usuario,metas,revision),
 };
 return crearServicioComunidades(persistencia);
}
export const servicioComunidades=componerServicioComunidades();

import {crearServicioExpedientes} from './expedientes.service.js';
import {crearServicioCapacidades} from './capacidades.service.js';
import {crearServicioNecesidades} from './necesidades.service.js';
import {guardarExpedienteEnRepositorio,obtenerExpedienteEnRepositorio} from './expedientes.repository.js';
import {consultarCapacidadesEnRepositorio,guardarCapacidadesEnRepositorio} from './capacidades.repository.js';
import {consultarNecesidadesEnRepositorio,insertarNecesidadEnRepositorio} from './necesidades.repository.js';

export function componerServicioExpedientes(pool:Pool|null=databasePool){
 return crearServicioExpedientes({
  guardar:(org,usuario,datos,edicion)=>guardarExpedienteEnRepositorio(org,usuario,datos,pool,edicion),
  obtener:(org,id)=>obtenerExpedienteEnRepositorio(org,id,pool),
 });
}
export function componerServicioCapacidades(pool:Pool|null=databasePool){
 return crearServicioCapacidades({
  consultar:(org,id)=>consultarCapacidadesEnRepositorio(org,id,pool),
  guardar:(org,id,usuario,datos)=>guardarCapacidadesEnRepositorio(org,id,usuario,datos,pool),
 });
}
export function componerServicioNecesidades(pool:Pool|null=databasePool){
 return crearServicioNecesidades({
  consultar:(org,id)=>consultarNecesidadesEnRepositorio(org,id,pool),
  insertar:(org,id,usuario,datos)=>insertarNecesidadEnRepositorio(org,id,usuario,datos,pool),
 });
}
export const servicioExpedientes=componerServicioExpedientes();
export const servicioCapacidades=componerServicioCapacidades();
export const servicioNecesidades=componerServicioNecesidades();
