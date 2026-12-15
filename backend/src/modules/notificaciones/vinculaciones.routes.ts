import {Router} from 'express';
import type {Pool} from 'pg';
import {authenticateAccessToken} from '../../middleware/auth.middleware.js';
import {crearServicioVinculaciones,secretoWebhookValido} from './vinculaciones.service.js';
export function crearRouterVinculaciones(db:Pool|null,enviar:(chat:string,mensaje:string)=>Promise<{estado:string}>){
 const router=Router();
 const servicio=db?crearServicioVinculaciones(db,process.env.TELEGRAM_BOT_USERNAME??'',enviar):null;
 const disponible=()=>process.env.TELEGRAM_ENABLED==='true'&&!!servicio&&!!process.env.TELEGRAM_WEBHOOK_SECRET;
 router.post('/telegram/webhook',async(req,res)=>{
  if(!disponible()||!secretoWebhookValido(req.get('X-Telegram-Bot-Api-Secret-Token'),process.env.TELEGRAM_WEBHOOK_SECRET)){res.sendStatus(403);return;}
  await servicio!.confirmar(req.body);res.sendStatus(200);
 });
 router.use(authenticateAccessToken);
 router.use((_req,res,next)=>{res.set('Cache-Control','no-store');if(!servicio){res.sendStatus(503);return;}next();});
 router.get('/telegram',async(req,res)=>{res.json({...await servicio!.estado(req.auth!.sub,req.auth!.organizacionId),disponible:disponible()});});
 router.post('/telegram/vincular',async(req,res)=>{
  if(!disponible()){res.sendStatus(503);return;}
  const resultado=await servicio!.iniciar(req.auth!.sub,req.auth!.organizacionId);
  if(!resultado){res.status(409).json({message:'No fue posible generar una vinculación.'});return;}
  res.json(resultado);
 });
 router.post('/telegram/confirmar',async(req,res)=>{
  if(!disponible()){res.sendStatus(503);return;}
  if(!await servicio!.confirmarSesion(req.auth!.sub,req.auth!.organizacionId,req.body?.codigo)){res.status(409).json({message:'Código inválido, vencido o vinculación no disponible.'});return;}
  res.sendStatus(204);
 });
 router.put('/telegram/preferencia',async(req,res)=>{
  if(typeof req.body?.habilitado!=='boolean'){res.sendStatus(400);return;}
  if(req.body.habilitado&&!disponible()){res.sendStatus(503);return;}
  if(!await servicio!.preferencia(req.auth!.sub,req.auth!.organizacionId,req.body.habilitado)){res.sendStatus(409);return;}
  res.sendStatus(204);
 });
 router.delete('/telegram',async(req,res)=>{await servicio!.desvincular(req.auth!.sub,req.auth!.organizacionId);res.sendStatus(204);});
 return router;
}
