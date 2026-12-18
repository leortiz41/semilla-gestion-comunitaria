import {databasePool} from '../../config/database.js';
import * as repo from './plantillas.repository.js';
import {crearServicioPlantillas} from './plantillas.service.js';
import {crearControladoresPlantillas} from './plantillas.controller.js';
const db=databasePool;
export const controladoresPlantillas=crearControladoresPlantillas(crearServicioPlantillas(db?{
 listar:(...args)=>repo.listarPlantillas(db,...args),
 historial:(...args)=>repo.historialPlantilla(db,...args),
 publicar:(...args)=>repo.publicarPlantilla(db,...args),
}:null));
