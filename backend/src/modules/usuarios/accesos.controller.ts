import type {RequestHandler,Response} from 'express';
import {esUuid} from '../../domain/expediente.js';
import {listaPermisosValida,rolRestringible} from './accesos.domain.js';
import {ErrorAcceso} from './accesos.service.js';
import type {crearServicioAccesos} from './accesos.service.js';
function responderError(res:Response,error:unknown,mensaje:string){if(error instanceof ErrorAcceso){res.status(error.status).json({message:error.message});return;}console.error(mensaje,error);res.status(500).json({message:mensaje});}
export function crearControladoresAccesos(servicio:ReturnType<typeof crearServicioAccesos>){
const configuracion:RequestHandler=async(req,res)=>{try{const datos=await servicio.configuracion(req.auth!.organizacionId,req.auth!.sub);res.set('Cache-Control','no-store');res.json(datos);}catch(error){responderError(res,error,'No se pudo consultar la configuración de accesos.');}};
const permisosCuenta:RequestHandler=async(req,res)=>{const id=req.params.id,permitidos=req.body?.permisos;if(!esUuid(id)||!listaPermisosValida(permitidos)){res.status(400).json({message:'La lista de permisos no es válida.'});return;}try{res.json(await servicio.permisosCuenta(req.auth!.organizacionId,req.auth!.sub,id,permitidos));}catch(error){responderError(res,error,'No se pudo actualizar la configuración de permisos.');}};
const estadoCuenta:RequestHandler=async(req,res)=>{const id=req.params.id,activo=req.body?.activo;if(!esUuid(id)||typeof activo!=='boolean'){res.status(400).json({message:'Cuenta o estado no válido.'});return;}if(id===req.auth!.sub){res.status(409).json({message:'No podés desactivar ni modificar tu propia cuenta desde este panel.'});return;}try{res.json(await servicio.estadoCuenta(req.auth!.organizacionId,req.auth!.sub,id,activo));}catch(error){responderError(res,error,'No se pudo actualizar el estado de la cuenta.');}};
const permisosRol:RequestHandler=async(req,res)=>{const nombre=req.params.nombre,permitidos=req.body?.permisos;if(!rolRestringible(nombre)||!listaPermisosValida(permitidos)){res.status(400).json({message:'Perfil o lista de permisos no válida.'});return;}try{res.json(await servicio.permisosRol(req.auth!.organizacionId,req.auth!.sub,nombre,permitidos));}catch(error){responderError(res,error,'No fue posible guardar los permisos del perfil.');}};

return {configuracion,permisosCuenta,estadoCuenta,permisosRol};
}
