import { databasePool } from '../../config/database.js';
import { crearControladoresAuth } from './auth.controller.js';
import { crearServicioAuth } from './auth.service.js';

import { crearServicioRecuperacion } from './recuperacion/recuperacion.service.js';
import { configuracionRecuperacion } from './recuperacion/recuperacion.config.js';
import { enviarCorreo } from '../../infrastructure/notifications/correo.service.js';

export const controladoresAuth = crearControladoresAuth(crearServicioAuth(databasePool),crearServicioRecuperacion(databasePool,configuracionRecuperacion,enviarCorreo));
