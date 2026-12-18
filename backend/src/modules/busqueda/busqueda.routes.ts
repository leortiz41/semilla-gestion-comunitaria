import {Router,type RequestHandler} from 'express';
import {authenticateAccessToken} from '../../middleware/auth.middleware.js';
import {buscarGlobal} from './busqueda.composition.js';
export function crearRouterBusqueda(autenticacion:RequestHandler=authenticateAccessToken,buscar:RequestHandler=buscarGlobal){
 const router=Router();
 router.get('/',autenticacion,buscar);
 return router;
}
export const busquedaRouter=crearRouterBusqueda();
