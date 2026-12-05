import {Router} from 'express';
import {authenticateAccessToken} from '../../middleware/auth.middleware.js';
import * as c from './auth.controller.js';
export const authRouter=Router();
authRouter.post('/login',c.iniciarSesion);
authRouter.post('/refresh',c.renovarSesion);
authRouter.post('/logout',c.cerrarSesion);
authRouter.get('/me',authenticateAccessToken,c.usuarioActual);
authRouter.post('/cambiar-contrasena',authenticateAccessToken,c.cambiarContrasena);
