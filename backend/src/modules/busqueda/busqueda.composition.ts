import type {Pool} from 'pg';
import {databasePool} from '../../config/database.js';
import {buscarCategoria} from './busqueda.repository.js';
import {crearServicioBusqueda} from './busqueda.service.js';
import {crearControladorBusqueda} from './busqueda.controller.js';
export function componerBusqueda(db:Pool|null){
 return crearControladorBusqueda(db?crearServicioBusqueda((...args)=>buscarCategoria(db,...args)):null);
}
export const buscarGlobal=componerBusqueda(databasePool);
