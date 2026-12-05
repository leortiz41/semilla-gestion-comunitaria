import {databasePool} from '../../config/database.js';
import type {Nodo,DatosContrato} from './contratos.domain.js';
import * as repo from './contratos.repository.js';
export class ErrorContrato extends Error{constructor(public status:number,message:string){super(message);}}
export function baseDisponible(){return !!databasePool;}
function pool(){if(!databasePool)throw new ErrorContrato(503,'Base no disponible.');return databasePool;}
async function transaccion<T>(fn:(db:import('pg').PoolClient)=>Promise<T>){const db=await pool().connect();try{await db.query('BEGIN');const resultado=await fn(db);await db.query('COMMIT');return resultado;}catch(error){await db.query('ROLLBACK');throw error;}finally{db.release();}}
export async function opciones(org:string){const db=pool();const [o,p,v,t]=await Promise.all([repo.organizacion(db,org),repo.proyectos(db,org),repo.proveedores(db,org),repo.personal(db,org)]);if(!o.rows.length)throw new ErrorContrato(404,'Organización no encontrada.');return {organizacion:o.rows[0],proyectos:p.rows,proveedores:v.rows,personal:t.rows};}
export async function plantillas(org:string){return (await repo.plantillas(pool(),org)).rows;}
export async function documentos(org:string){return (await repo.documentos(pool(),org)).rows;}
export function crearPlantilla(org:string,usuario:string,nombre:string,contenido:Nodo){return transaccion(async db=>{const {rows}=await repo.crearPlantilla(db,org,nombre,contenido,usuario);await repo.auditar(db,usuario,'CREAR_PLANTILLA_CONTRATO','plantillas_contrato',rows[0].id,{nombre:nombre.trim()});return rows[0];});}
export function editarPlantilla(id:string,org:string,usuario:string,version:number,contenido:Nodo){return transaccion(async db=>{const {rows}=await repo.editarPlantilla(db,id,org,version,contenido);if(!rows.length)throw new ErrorContrato(409,'Plantilla modificada por otro usuario o no disponible.');await repo.auditar(db,usuario,'EDITAR_PLANTILLA_CONTRATO','plantillas_contrato',rows[0].id,{version:rows[0].version});return rows[0];});}
export function crearDocumento(org:string,usuario:string,d:DatosContrato){return transaccion(async db=>{
 const p=await repo.proyecto(db,d.proyectoId,org);
 const v=d.proveedorId?await repo.proveedor(db,d.proveedorId,org):null;
 const t=d.personalId?await repo.trabajador(db,d.personalId,d.proyectoId,org):null;
 const pl=d.plantillaId?await repo.plantilla(db,d.plantillaId,org):null;
 if(!p.rowCount||(v&&!v.rowCount)||(t&&!t.rowCount)||(pl&&!pl.rowCount))throw new ErrorContrato(404,'Proyecto, contratista o plantilla fuera de la organización.');
 const {rows}=await repo.crearDocumento(db,org,d,usuario);
 await repo.versionInicial(db,rows[0].id,d.contenido,usuario);
 await repo.auditar(db,usuario,'CREAR_BORRADOR_CONTRATO','contratos_documento',rows[0].id,{proyectoId:d.proyectoId});return rows[0];
});}
export function editarDocumento(id:string,org:string,usuario:string,version:number,titulo:string,contenido:Nodo){return transaccion(async db=>{
 const {rows}=await repo.editarDocumento(db,id,org,version,titulo,contenido,usuario);
 if(!rows.length)throw new ErrorContrato(409,'Este borrador fue modificado o no está disponible para edición.');
 await repo.guardarVersion(db,rows[0].id,rows[0].version,contenido,usuario);
 await repo.auditar(db,usuario,'EDITAR_BORRADOR_CONTRATO','contratos_documento',rows[0].id,{version:rows[0].version});return rows[0];
});}
