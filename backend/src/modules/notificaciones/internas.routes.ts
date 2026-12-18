import {Router} from 'express';
import type {Pool} from 'pg';
import {crearAutenticacion} from '../../middleware/auth.middleware.js';
import {accesoSolicitudes} from '../../domain/autorizacion-pagos.js';
import {bandejaInterna,marcarInterna,indicadoresInternos} from './internas.repository.js';
export function crearRouterInternas(db:Pool|null){
 const router=Router();
 router.use(crearAutenticacion(db));
 router.use((_req,res,next)=>{res.set('Cache-Control','no-store');if(!db){res.sendStatus(503);return;}next();});
 router.get('/',async(req,res)=>{
   const actor=req.auth!;
   res.json(await bandejaInterna(db!,actor.organizacionId,actor.sub,accesoSolicitudes(actor)));
 });
 router.get('/indicadores',async(req,res)=>{
   const periodo=req.query.dias??'30';
   if(periodo!=='7'&&periodo!=='30'&&periodo!=='90'){res.sendStatus(400);return;}
   const dias=Number(periodo) as 7|30|90;
   res.json(await indicadoresInternos(db!,req.auth!.organizacionId,req.auth!.sub,dias));
 });
 router.patch('/leer-todas',async(req,res)=>{await marcarInterna(db!,req.auth!.organizacionId,req.auth!.sub,null);res.sendStatus(204);});
 router.patch('/:id/leer',async(req,res)=>{
 const id=req.params.id;
 if(typeof id!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)){res.sendStatus(400);return;}
 await marcarInterna(db!,req.auth!.organizacionId,req.auth!.sub,id);res.sendStatus(204);
 });
 return router;
}
