import { databasePool } from '../../config/database.js';
import {crearControladoresAsignacionesFamilia} from './asignaciones-familias.controller.js';
import {crearServicioAsignacionesFamilia} from './asignaciones-familias.service.js';
import * as asignacionesRepo from './asignaciones-familias.repository.js';
import {crearControladoresFamilias,crearControladorEstadoFamilia} from './familias.controller.js';
import {crearServicioFamilias,crearServicioEstadoFamilia} from './familias.service.js';
import * as familiasRepo from './familias.repository.js';
import {crearControladoresPerfilesFamilia} from './perfiles-familia.controller.js';
import * as servicio2 from './perfiles-familia.service.js';

import type {Pool} from 'pg';
export function componerFamilias(db:Pool|null){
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
const {listarProyectosElegibles,listarEvaluacionesFamiliares,guardarEvaluacionFamiliar,revisarEvaluacionFamiliar}=crearControladoresPerfilesFamilia(db?{
 consultarProyectosDePerfiles:(...args)=>servicio2.consultarProyectosDePerfiles(...args,db),
 consultarPerfilesFamiliares:(...args)=>servicio2.consultarPerfilesFamiliares(...args,db),
 persistirEvaluacionFamiliar:(...args)=>servicio2.persistirEvaluacionFamiliar(...args,db),
 persistirRevisionFamiliar:(...args)=>servicio2.persistirRevisionFamiliar(...args,db),
}:null);

return {consultarBrigadasFamiliares,actualizarBrigadaFamiliar,listarComunidadesPermitidas,listarExpedientesFamiliares,consultarExpedienteFamiliar,registrarFamilia,modificarFamilia,actualizarEstadoFamilia,listarProyectosElegibles,listarEvaluacionesFamiliares,guardarEvaluacionFamiliar,revisarEvaluacionFamiliar};
}
export const {consultarBrigadasFamiliares,actualizarBrigadaFamiliar,listarComunidadesPermitidas,listarExpedientesFamiliares,consultarExpedienteFamiliar,registrarFamilia,modificarFamilia,actualizarEstadoFamilia,listarProyectosElegibles,listarEvaluacionesFamiliares,guardarEvaluacionFamiliar,revisarEvaluacionFamiliar}=componerFamilias(databasePool);
