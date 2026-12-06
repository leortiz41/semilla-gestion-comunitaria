import type {RequestHandler} from 'express';
import {esUuid} from '../../domain/expediente.js';
import {datosIntegrante,validarIntegrante} from './integrantes-familia.domain.js';
import * as servicio from './integrantes-familia.service.js';
export function crearControladoresIntegrantes(casos:ReturnType<typeof servicio.crearServicioIntegrantes>=servicio){
const listar:RequestHandler=async(req,res)=>{
  if (!esUuid(req.params.familiaId)) { res.status(400).json({ message:'Familia no válida.' }); return; }
  try {
    if (!casos.baseDisponible()) { res.status(503).json({message:'Base no disponible.'}); return; }
    const rows=await casos.listar(req.params.familiaId,req.auth!.organizacionId);
    res.set('Cache-Control','no-store');
    res.json({ integrantes: rows });
  } catch(error) {
    console.error('Error consultando integrantes familiares:',error);
    res.status(500).json({message:'No fue posible consultar los integrantes.'});
  }
};
const parentescos:RequestHandler=async(_req,res)=>{
  try {
    if (!casos.baseDisponible()) { res.status(503).json({message:'Base no disponible.'}); return; }
    const rows=await casos.parentescos();
    res.json({parentescos:rows});
  } catch(error) {
    console.error('Error consultando parentescos:',error);
    res.status(500).json({message:'No fue posible consultar parentescos.'});
  }
};
const grados:RequestHandler=async(req,res)=>{
  try {
    if (!casos.baseDisponible()) { res.status(503).json({message:'Base no disponible.'});return; }
    const rows=await casos.grados(req.auth!.organizacionId);
    res.json({grados:rows});
  } catch(error) {
    console.error('Error consultando grados:',error);
    res.status(500).json({message:'No fue posible consultar los grados.'});
  }
};
const crearGrado:RequestHandler=async(req,res)=>{
  const nombre=typeof req.body?.nombre==='string'?req.body.nombre.trim():'';
  const nivel=typeof req.body?.nivel==='string'?req.body.nivel.trim():'';
  if(!nombre || nombre.length>100 || !nivel || nivel.length>60){
    res.status(400).json({message:'Ingresá nombre y nivel válidos.'});return;
  }
  try {
    if (!casos.baseDisponible()) {res.status(503).json({message:'Base no disponible.'});return;}
    const grado=await casos.crearGrado(req.auth!.organizacionId,nombre,nivel);
    if(!grado){res.status(409).json({message:'Ese grado ya está registrado.'});return;}
    res.status(201).json({grado});
  }catch(error){
    console.error('Error creando grado de estudio:',error);
    res.status(500).json({message:'No fue posible crear el grado.'});
  }
};
const registrar:RequestHandler=async(req,res)=>{
  const familiaIdSolicitada=req.params.familiaId;
  const datosSolicitud=req.body||{};
  const integranteValidado=datosIntegrante(datosSolicitud);
  if(!esUuid(familiaIdSolicitada)||!validarIntegrante(integranteValidado)){
    res.status(400).json({message:'Revisá los datos y escolaridad del integrante.'});return;
  }
  if(!casos.baseDisponible()){res.status(503).json({message:'Base no disponible.'});return;}
  try{
    res.status(201).json(await casos.registrar(familiaIdSolicitada,req.auth!.organizacionId,integranteValidado));
  }catch(error){
    if(error instanceof servicio.ErrorIntegrante){res.status(error.status).json({message:error.message});return;}
    console.error('Error registrando integrante:',error);
    res.status(500).json({message:'No fue posible registrar el integrante.'});
  }
};
const editar:RequestHandler=async(req,res)=>{
  const {familiaId,miembroId}=req.params;
  const integranteValidado=datosIntegrante(req.body||{});
  if(!esUuid(familiaId)||!esUuid(miembroId)||!validarIntegrante(integranteValidado)){
    res.status(400).json({message:'Datos del integrante inválidos.'});return;
  }
  if(!casos.baseDisponible()){res.status(503).json({message:'Base no disponible.'});return;}
  try{
    await casos.editar(miembroId,familiaId,req.auth!.organizacionId,integranteValidado);res.sendStatus(204);
  }catch(error){
    if(error instanceof servicio.ErrorIntegrante){res.status(error.status).json({message:error.message});return;}
    console.error('Error actualizando integrante:',error);
    res.status(500).json({message:'No fue posible actualizar el integrante.'});
  }
};
const salida:RequestHandler=async(req,res)=>{
  const {familiaId,miembroId}=req.params;
  if(!esUuid(familiaId)||!esUuid(miembroId)){res.status(400).json({message:'Integrante inválido.'});return;}
  try{
    if(!casos.baseDisponible()){res.status(503).json({message:'Base no disponible.'});return;}
    const rowCount=await casos.salida(miembroId,familiaId,req.auth!.organizacionId);
    if(!rowCount){res.status(404).json({message:'Integrante no disponible.'});return;}
    res.sendStatus(204);
  }catch(error){
    console.error('Error registrando salida de integrante:',error);
    res.status(500).json({message:'No fue posible registrar la salida.'});
  }
};

return {listar,parentescos,grados,crearGrado,registrar,editar,salida};
}
export const {listar,parentescos,grados,crearGrado,registrar,editar,salida}=crearControladoresIntegrantes();
