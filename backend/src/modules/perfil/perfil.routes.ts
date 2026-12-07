import {Router} from 'express';
import {authenticateAccessToken} from '../../middleware/auth.middleware.js';
import {consultar,actualizar} from './perfil.composition.js';
export const perfilRouter=Router();
perfilRouter.use(authenticateAccessToken);
perfilRouter.get('/',consultar);
perfilRouter.put('/',actualizar);
