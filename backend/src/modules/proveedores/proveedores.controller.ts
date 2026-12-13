import type {RequestHandler} from 'express';
import {esUuid} from '../../domain/expediente.js';
import {validarProveedor,datosValidos,tipoBaseDuplicado} from './proveedores.domain.js';
import type {ServicioProveedores} from './proveedores.service.js';
export function crearControladoresProveedores(servicio:ServicioProveedores){
const listarTipos:RequestHandler=async(req,res)=>{
 if(!servicio.baseDisponible()){res.status(503).json({message:'Base de datos no disponible.'});return;}
 try{const tipos=await servicio.listarTipos(req.auth!.organizacionId);res.set('Cache-Control','no-store');res.json({tipos});}
 catch(error){console.error('Error consultando tipos de proveedor:',error);res.status(500).json({message:'No fue posible consultar los tipos.'});}
};
const crearTipo:RequestHandler=async(req,res)=>{
 const nombre=typeof req.body?.nombre==='string'?req.body.nombre.trim():'';
 const descripcion=typeof req.body?.descripcion==='string'?req.body.descripcion.trim():'';
 if(nombre.length<2||nombre.length>80||descripcion.length>240){res.status(400).json({message:'Ingresá un nombre de 2 a 80 caracteres y una descripción de hasta 240.'});return;}
 if(tipoBaseDuplicado(nombre)){res.status(409).json({message:'Este tipo ya está en la lista.'});return;}
 if(!servicio.baseDisponible()){res.status(503).json({message:'Base de datos no disponible.'});return;}
 try{res.status(201).json({tipo:await servicio.crearTipo(req.auth!.organizacionId,nombre,descripcion)});}
 catch(error){if((error as {code?:string}).code==='23505'){res.status(409).json({message:'Ya existe un tipo con ese nombre en la organización.'});return;}console.error('Error registrando tipo de proveedor:',error);res.status(500).json({message:'No fue posible registrar el tipo.'});}
};
const listar:RequestHandler=async(req,res)=>{
 if(!servicio.baseDisponible()){res.status(503).json({message:'Base de datos no disponible.'});return;}
 try{const proveedores=await servicio.listar(req.auth!.organizacionId);res.set('Cache-Control','no-store');res.json({proveedores});}
 catch(error){console.error('Error consultando proveedores:',error);res.status(500).json({message:'No se pudieron consultar los proveedores.'});}
};
const crear:RequestHandler=async(req,res)=>{
 const d=validarProveedor(req.body);
 if(!datosValidos(d)){res.status(400).json({message:'Revisá nombre, tipo y datos de contacto.'});return;}
 if(!servicio.baseDisponible()){res.status(503).json({message:'Base de datos no disponible.'});return;}
 try{
 if(!await servicio.tipoAutorizado(d.tipo!,req.auth!.organizacionId)){res.status(400).json({message:'Revisá nombre, tipo y datos de contacto.'});return;}
 res.status(201).json({id:await servicio.crear(req.auth!.organizacionId,d)});
 }catch(error){if((error as {code?:string}).code==='23505'){res.status(409).json({message:'El RTN ya está registrado en esta organización.'});return;}console.error('Error creando proveedor:',error);res.status(500).json({message:'No se pudo registrar el proveedor.'});}
};
const editar:RequestHandler=async(req,res)=>{
 if(!esUuid(req.params.id)){res.status(400).json({message:'Identificador no válido.'});return;}
 const d=validarProveedor(req.body),activo=req.body?.activo;
 if(!datosValidos(d)||typeof activo!=='boolean'){res.status(400).json({message:'Datos del proveedor no válidos.'});return;}
 if(!servicio.baseDisponible()){res.status(503).json({message:'Base de datos no disponible.'});return;}
 try{
 if(!await servicio.tipoAutorizado(d.tipo!,req.auth!.organizacionId)){res.status(400).json({message:'Datos del proveedor no válidos.'});return;}
 if(!await servicio.editar(req.params.id,req.auth!.organizacionId,d,activo)){res.status(404).json({message:'Proveedor no encontrado.'});return;}
 res.sendStatus(204);
 }catch(error){if((error as {code?:string}).code==='23505'){res.status(409).json({message:'RTN duplicado.'});return;}console.error('Error actualizando proveedor:',error);res.status(500).json({message:'No se pudo actualizar el proveedor.'});}
};

return {listarTipos,crearTipo,listar,crear,editar};
}
