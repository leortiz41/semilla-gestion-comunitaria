import {Router} from 'express';
import type {Pool} from 'pg';
import {authenticateAccessToken,requireRole,requirePermission} from '../../middleware/auth.middleware.js';
import {resumenNotificaciones,listarNotificaciones} from './administracion.repository.js';
const estados=['PENDIENTE','PROCESANDO','ENVIADA','FALLIDA','CANCELADA'];
export function crearRouterAdministracionNotificaciones(db:Pool|null){
 const router=Router();
 router.use(authenticateAccessToken,requireRole('ADMINISTRADOR'),requirePermission('auditoria.ver'));
 router.use((_req,res,next)=>{res.set('Cache-Control','no-store');if(!db){res.sendStatus(503);return;}next();});
 router.get('/resumen',async(req,res)=>{res.json({resumen:await resumenNotificaciones(db!,req.auth!.organizacionId)});});
 router.get('/historial',async(req,res)=>{
  const estado=req.query.estado??null;
  const pagina=Number(req.query.pagina??1);
  if((estado!==null&&(typeof estado!=='string'||!estados.includes(estado)))||!Number.isSafeInteger(pagina)||pagina<1||pagina>10000){res.sendStatus(400);return;}
  res.json({...await listarNotificaciones(db!,req.auth!.organizacionId,estado,25,(pagina-1)*25),pagina});
 });
 return router;
}
