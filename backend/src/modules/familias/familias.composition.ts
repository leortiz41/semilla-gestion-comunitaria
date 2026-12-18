import {crearControladoresIdentificacionFamilia} from './identificacion-familia.controller.js';
import {crearServicioIdentificacionFamilia} from './identificacion-familia.service.js';
import * as identificacion from './identificacion-familia.repository.js';
import { databasePool } from '../../config/database.js';
import {crearControladoresAsignacionesFamilia} from './asignaciones-familias.controller.js';
import {crearServicioAsignacionesFamilia} from './asignaciones-familias.service.js';
import * as asignacionesRepo from './asignaciones-familias.repository.js';
import {crearControladoresFamilias,crearControladorEstadoFamilia} from './familias.controller.js';
import {crearServicioFamilias,crearServicioEstadoFamilia} from './familias.service.js';
import * as familiasRepo from './familias.repository.js';
import {crearControladoresPerfilesFamilia} from './perfiles-familia.controller.js';
import {crearServicioPerfilesFamilia} from './perfiles-familia.service.js';
import * as perfilesRepo from './perfiles-familia.repository.js';

import type {Pool} from 'pg';
export function componerFamilias(db:Pool|null){
const {buscarFamiliasPaginadas,registrarConReferente,actualizarReferente}=crearControladoresIdentificacionFamilia(db?crearServicioIdentificacionFamilia({buscar:(org,f)=>identificacion.buscarFamilias(db,org,f),registrar:(d,r,org)=>identificacion.registrarFamiliaConReferente(db,d,r,org),asignar:(f,m,t,org,a)=>identificacion.asignarReferenteFamilia(db,f,m,t,org,a)}):null);
const actualizarEstadoFamilia=crearControladorEstadoFamilia(db?crearServicioEstadoFamilia((id,activo,actor,org)=>familiasRepo.cambiarEstadoFamilia(db,id,activo,actor,org)):null);

const {consultarBrigadasFamiliares,actualizarBrigadaFamiliar}=crearControladoresAsignacionesFamilia(db?crearServicioAsignacionesFamilia({
 consultarBrigadas:async(familia,perfil,org)=>(await asignacionesRepo.consultarBrigadasFamilia(db,familia,perfil,org)).rows,
 persistirAsignacion:(familia,perfil,brigada,usuario,org)=>asignacionesRepo.persistirAsignacionBrigada(db,familia,perfil,brigada,usuario,org),
}):null);
const {listarComunidadesPermitidas,listarExpedientesFamiliares,consultarExpedienteFamiliar,registrarFamilia,modificarFamilia}=crearControladoresFamilias(db?crearServicioFamilias({
 consultarComunidades:async(org)=>(await familiasRepo.consultarComunidadesParaFamilias(db,org)).rows,
 consultarFamilias:async(org)=>(await familiasRepo.consultarFamiliasPorOrganizacion(db,org)).rows,
 consultarFamilia:async(id,org)=>(await familiasRepo.consultarFamiliaPorId(db,id,org)).rows[0]??null,
 insertarFamilia:async(datos,org)=>(await familiasRepo.insertarFamilia(db,datos,org)).rows[0]??null,
 editarFamilia:async(id,datos,activo,org)=>Boolean((await familiasRepo.editarFamilia(db,id,datos,activo,org)).rowCount),
}):null);
const {listarProyectosElegibles,listarEvaluacionesFamiliares,guardarEvaluacionFamiliar,revisarEvaluacionFamiliar}=crearControladoresPerfilesFamilia(db?crearServicioPerfilesFamilia({
 consultarProyectosDePerfiles:(parametros)=>perfilesRepo.consultarProyectosDePerfilesEnRepositorio(db,parametros),
 consultarPerfilesFamiliares:(parametros)=>perfilesRepo.consultarPerfilesFamiliaresEnRepositorio(db,parametros),
 persistirEvaluacionFamiliar:(parametros)=>perfilesRepo.persistirEvaluacionFamiliarEnRepositorio(db,parametros),
 persistirRevisionFamiliar:(parametros)=>perfilesRepo.persistirRevisionFamiliarEnRepositorio(db,parametros),
}):null);

return {buscarFamiliasPaginadas,registrarConReferente,actualizarReferente,consultarBrigadasFamiliares,actualizarBrigadaFamiliar,listarComunidadesPermitidas,listarExpedientesFamiliares,consultarExpedienteFamiliar,registrarFamilia,modificarFamilia,actualizarEstadoFamilia,listarProyectosElegibles,listarEvaluacionesFamiliares,guardarEvaluacionFamiliar,revisarEvaluacionFamiliar};
}
export const {buscarFamiliasPaginadas,registrarConReferente,actualizarReferente,consultarBrigadasFamiliares,actualizarBrigadaFamiliar,listarComunidadesPermitidas,listarExpedientesFamiliares,consultarExpedienteFamiliar,registrarFamilia,modificarFamilia,actualizarEstadoFamilia,listarProyectosElegibles,listarEvaluacionesFamiliares,guardarEvaluacionFamiliar,revisarEvaluacionFamiliar}=componerFamilias(databasePool);
