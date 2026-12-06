import {Router} from 'express';
import {estado,crear} from './inicializacion.controller.js';
export const inicializacionSuperadministradorRouter=Router();
inicializacionSuperadministradorRouter.get('/estado',estado);
inicializacionSuperadministradorRouter.post('/',crear);
