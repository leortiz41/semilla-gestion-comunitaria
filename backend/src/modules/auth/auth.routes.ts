import {Router} from 'express';
import {authenticateAccessToken} from '../../middleware/auth.middleware.js';
import * as c from './auth.controller.js';
import type {RequestHandler} from 'express';
export function crearRouterAuth(autenticacion:RequestHandler=authenticateAccessToken,controladores:ReturnType<typeof c.crearControladoresAuth>=c){
const authRouter=Router();
authRouter.post('/login',controladores.iniciarSesion);
authRouter.post('/refresh',controladores.renovarSesion);
authRouter.post('/logout',controladores.cerrarSesion);
authRouter.get('/me',autenticacion,controladores.usuarioActual);
authRouter.post('/cambiar-contrasena',autenticacion,controladores.cambiarContrasena);

return authRouter;
}
export const authRouter=crearRouterAuth();
