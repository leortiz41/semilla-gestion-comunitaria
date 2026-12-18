import { databasePool } from '../../config/database.js';
import { crearControladoresAuth } from './auth.controller.js';
import { crearServicioAuth } from './auth.service.js';

export const controladoresAuth = crearControladoresAuth(crearServicioAuth(databasePool));
