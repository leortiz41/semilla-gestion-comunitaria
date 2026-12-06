import { databasePool } from '../../config/database.js';
import {crearControladoresAsignacionesFamilia} from './asignaciones-familias.controller.js';
import * as servicio0 from './asignaciones-familias.service.js';
import {crearControladoresFamilias} from './familias.controller.js';
import * as servicio1 from './familias.service.js';
import {crearControladoresPerfilesFamilia} from './perfiles-familia.controller.js';
import * as servicio2 from './perfiles-familia.service.js';

import type {Pool} from 'pg';
export function componerFamilias(db:Pool|null){

const {consultarBrigadasFamiliares,actualizarBrigadaFamiliar}=crearControladoresAsignacionesFamilia(db?{
 listarBrigadasElegibles:(...args)=>servicio0.listarBrigadasElegibles(...args,db),
 asignarBrigadaFamiliar:(...args)=>servicio0.asignarBrigadaFamiliar(...args,db),
}:null);
const {listarComunidadesPermitidas,listarExpedientesFamiliares,consultarExpedienteFamiliar,registrarFamilia,modificarFamilia}=crearControladoresFamilias(db?{
 listarComunidadesFamilia:(...args)=>servicio1.listarComunidadesFamilia(...args,db),
 listarFamilias:(...args)=>servicio1.listarFamilias(...args,db),
 obtenerFamilia:(...args)=>servicio1.obtenerFamilia(...args,db),
 crearFamilia:(...args)=>servicio1.crearFamilia(...args,db),
 actualizarFamilia:(...args)=>servicio1.actualizarFamilia(...args,db),
}:null);
const {listarProyectosElegibles,listarEvaluacionesFamiliares,guardarEvaluacionFamiliar,revisarEvaluacionFamiliar}=crearControladoresPerfilesFamilia(db?{
 consultarProyectosDePerfiles:(...args)=>servicio2.consultarProyectosDePerfiles(...args,db),
 consultarPerfilesFamiliares:(...args)=>servicio2.consultarPerfilesFamiliares(...args,db),
 persistirEvaluacionFamiliar:(...args)=>servicio2.persistirEvaluacionFamiliar(...args,db),
 persistirRevisionFamiliar:(...args)=>servicio2.persistirRevisionFamiliar(...args,db),
}:null);

return {consultarBrigadasFamiliares,actualizarBrigadaFamiliar,listarComunidadesPermitidas,listarExpedientesFamiliares,consultarExpedienteFamiliar,registrarFamilia,modificarFamilia,listarProyectosElegibles,listarEvaluacionesFamiliares,guardarEvaluacionFamiliar,revisarEvaluacionFamiliar};
}
export const {consultarBrigadasFamiliares,actualizarBrigadaFamiliar,listarComunidadesPermitidas,listarExpedientesFamiliares,consultarExpedienteFamiliar,registrarFamilia,modificarFamilia,listarProyectosElegibles,listarEvaluacionesFamiliares,guardarEvaluacionFamiliar,revisarEvaluacionFamiliar}=componerFamilias(databasePool);
