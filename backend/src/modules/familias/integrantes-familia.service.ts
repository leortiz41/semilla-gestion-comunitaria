import {databasePool} from '../../config/database.js';
import type {datosIntegrante} from './integrantes-familia.domain.js';
import * as repo from './integrantes-familia.repository.js';
type Datos=ReturnType<typeof datosIntegrante>;
export class ErrorIntegrante extends Error{constructor(public status:number,message:string){super(message);}}
export function crearServicioIntegrantes(conexion:typeof databasePool){
function baseDisponible(){return !!conexion;}
function pool(){if(!conexion)throw Error('Base no disponible');return conexion;}

async function listar(familiaId:string,org:string){return (await repo.consultarIntegrantes(pool(),familiaId,org)).rows;}
async function parentescos(){return (await repo.consultarParentescos(pool())).rows;}
async function grados(org:string){return (await repo.consultarGrados(pool(),org)).rows;}
async function crearGrado(org:string,nombre:string,nivel:string){return (await repo.insertarGrado(pool(),org,nombre,nivel)).rows[0]??null;}
async function transaccion<T>(fn:(db:import('pg').PoolClient)=>Promise<T>){const db=await pool().connect();try{await db.query('BEGIN');const r=await fn(db);await db.query('COMMIT');return r;}catch(e){await db.query('ROLLBACK');throw e;}finally{db.release();}}
function registrar(familiaId:string,org:string,d:Datos){return transaccion(async db=>{
 if(!(await repo.bloquearFamilia(db,familiaId,org)).rows.length)throw new ErrorIntegrante(404,'Familia no disponible.');
 if(d.parentescoId&&!(await repo.validarParentesco(db,d)).rows.length)throw new ErrorIntegrante(400,'Parentesco inválido.');
 if(d.gradoEstudioId&&!(await repo.validarGrado(db,d,org)).rows.length)throw new ErrorIntegrante(400,'Grado no disponible.');
 const persona=await repo.insertarPersona(db,d);
 if(d.esJefeHogar)await repo.quitarJefatura(db,familiaId);
 const {rows}=await repo.insertarMiembro(db,familiaId,persona.rows[0].id,d);return {id:rows[0].id};
});}
function editar(miembroId:string,familiaId:string,org:string,d:Datos){return transaccion(async db=>{
 const {rows:miembros}=await repo.bloquearMiembro(db,miembroId,familiaId,org);
 if(!miembros.length)throw new ErrorIntegrante(404,'Integrante activo no encontrado.');
 if(d.parentescoId&&!(await repo.validarParentescoEdicion(db,d)).rowCount)throw new ErrorIntegrante(400,'Parentesco inválido.');
 if(d.gradoEstudioId&&!(await repo.validarGradoEdicion(db,d,org)).rowCount)throw new ErrorIntegrante(400,'Grado inválido.');
 if(!(await repo.actualizarPersona(db,miembros[0].personaId,d)).rowCount)throw Error('La persona no está disponible.');
 if(d.esJefeHogar)await repo.quitarJefaturaEdicion(db,familiaId);
 await repo.actualizarMiembro(db,miembroId,d);
});}
async function salida(miembroId:string,familiaId:string,org:string){return !!(await repo.registrarSalida(pool(),miembroId,familiaId,org)).rowCount;}

return {baseDisponible,listar,parentescos,grados,crearGrado,registrar,editar,salida};
}
export const {baseDisponible,listar,parentescos,grados,crearGrado,registrar,editar,salida}=crearServicioIntegrantes(databasePool);
