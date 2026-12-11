import {Router} from 'express';
import {estado,crear} from './inicializacion.composition.js';
export const inicializacionSuperadministradorRouter=Router();
inicializacionSuperadministradorRouter.get('/estado',estado);
inicializacionSuperadministradorRouter.post('/',crear);
