import {Router,raw} from 'express';
import {authenticateAccessToken,requirePermission,requireRole} from '../../middleware/auth.middleware.js';
import * as composicion from './pagos.composition.js';
import type {RequestHandler} from 'express';
export function crearRouterPagosOperaciones(
 autenticacion:RequestHandler=authenticateAccessToken,
 controladores:ReturnType<typeof composicion.componerPagos>=composicion,
){
 const {crearSolicitud,revisarSolicitud,registrarAbono,confirmarAbono,listarOpciones,crearContrato,adjuntarEvidencia,listarEvidencias,descargarEvidencia,eliminarEvidencia}=controladores;
 const pagosOperacionesRouter=Router();
pagosOperacionesRouter.use(autenticacion,requireRole('ADMINISTRADOR','COORDINADOR','CAMPO'),requirePermission('pagos.ver'));
const solicitar=[requireRole('ADMINISTRADOR','COORDINADOR','CAMPO'),requirePermission('pagos.ver')];
const gestionar=[requireRole('ADMINISTRADOR','COORDINADOR'),requirePermission('pagos.gestionar')];
pagosOperacionesRouter.get('/opciones',listarOpciones);
pagosOperacionesRouter.post('/contratos',...gestionar,crearContrato);
pagosOperacionesRouter.post('/solicitudes',...solicitar,crearSolicitud);
pagosOperacionesRouter.get('/solicitudes/:id',controladores.verSolicitud);
pagosOperacionesRouter.post('/solicitudes/:id/revisar',...gestionar,revisarSolicitud);
pagosOperacionesRouter.post('/solicitudes/:id/abonos',...gestionar,registrarAbono);
pagosOperacionesRouter.post('/abonos/:id/confirmar',...gestionar,confirmarAbono);
pagosOperacionesRouter.get('/abonos/:id/evidencias',...gestionar,listarEvidencias);
pagosOperacionesRouter.post('/abonos/:id/evidencias',...gestionar,raw({type:['application/pdf','image/jpeg','image/png'],limit:'10mb'}),adjuntarEvidencia);
pagosOperacionesRouter.get('/abonos/:id/evidencias/:evidenciaId/archivo',...gestionar,descargarEvidencia);

pagosOperacionesRouter.delete('/abonos/:id/evidencias/:evidenciaId',...gestionar,eliminarEvidencia);

 return pagosOperacionesRouter;
}
export const pagosOperacionesRouter=crearRouterPagosOperaciones();
