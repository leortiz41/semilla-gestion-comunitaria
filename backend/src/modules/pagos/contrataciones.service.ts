import type {Pool} from 'pg';
import * as repo from './contrataciones.repository.js';
import type {DatosContratacion} from './contrataciones.repository.js';
export class ErrorContratacion extends Error{constructor(public status:number,message:string){super(message);}}
export function obtenerOpciones(pool:Pool,organizacionId:string){return repo.consultarOpciones(pool,organizacionId);}
export async function registrarContratacion(pool:Pool,actor:{organizacionId:string;sub:string},datos:DatosContratacion){
 const db=await pool.connect();
 try{
 await db.query('BEGIN');
 if(!(await repo.bloquearProyectoContratacion(db,datos.proyectoId,actor.organizacionId)).rowCount)throw new ErrorContratacion(404,'Proyecto no autorizado.');
 const personaId=await repo.insertarPersona(db,datos);
 const id=await repo.insertarContrato(db,personaId,datos);
 await repo.auditarContrato(db,actor.sub,id,datos);
 await db.query('COMMIT');return {id};
 }catch(error){await db.query('ROLLBACK');throw error;}finally{db.release();}
}
