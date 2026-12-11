import {databasePool} from '../../config/database.js';
import * as repo from './inicializacion.repository.js';
import {crearServicioInicializacion} from './inicializacion.service.js';
import {crearControladoresInicializacion} from './inicializacion.controller.js';
import type {ConfiguracionInicializacion} from './inicializacion.ports.js';

export function componerServicioInicializacion(config:()=>ConfiguracionInicializacion){
 return crearServicioInicializacion(repo,config);
}
export const {estadoInicializacionSuperadministrador,crearSuperadministradorInicial}=componerServicioInicializacion(()=>({
 conexiones:databasePool,
 secretoInstalacion:process.env.SEMILLA_SECRETO_INICIALIZACION,
 identificadorOrganizacion:process.env.SEMILLA_IDENTIFICADOR_ORGANIZACION_INICIALIZACION,
}));
export const {estado,crear}=crearControladoresInicializacion({estadoInicializacionSuperadministrador,crearSuperadministradorInicial});
