import {databasePool} from '../../config/database.js';
import type {AsignacionVivienda} from './asignacion-viviendas.domain.js';
import * as repo from './asignacion-viviendas.repository.js';
export class ErrorAsignacion extends Error{constructor(public status:number,message:string){super(message);}}
function pool(){if(!databasePool)throw new ErrorAsignacion(503,'Base no disponible.');return databasePool;}
export async function opciones(org:string){
 const db=pool();const [familias,brigadas,proyectos,cuentas]=await Promise.all([repo.familias(db,org),repo.brigadas(db,org),repo.proyectos(db,org),repo.cuentas(db,org)]);
 return {familias:familias.rows,brigadas:brigadas.rows,proyectos:proyectos.rows,cuentas:cuentas.rows};
}
export async function asignar(d:AsignacionVivienda,org:string,usuario:string){
 const {familiaId,brigadaId,cuentaId,proyectoId,nombreProyecto,fechaInicio,nivelRiesgo,numeroIntegrantes,numeroHabitaciones}=d;
 const db=await pool().connect();
 try{
 await db.query('BEGIN');
 const familia=await repo.bloquearFamilia(db,familiaId,org);
 if(!familia.rowCount)throw new ErrorAsignacion(404,'Familia no disponible.');
 const brigada=await repo.bloquearBrigada(db,brigadaId,org);
 const cuenta=await repo.consultarCuenta(db,cuentaId,org);
 if(!brigada.rowCount||!cuenta.rowCount)throw new ErrorAsignacion(404,'Brigada o cuenta donante no disponible.');
 let destino:string;
 if(!proyectoId){const creado=await repo.crearProyecto(db,familia.rows[0].comunidad,nombreProyecto,fechaInicio);destino=creado.rows[0].id;}
 else{const existente=await repo.bloquearProyecto(db,proyectoId,familia.rows[0].comunidad,org);if(!existente.rowCount)throw new ErrorAsignacion(404,'Proyecto no disponible para la comunidad.');destino=proyectoId;}
 const perfil=await repo.crearPerfil(db,familiaId,destino,numeroIntegrantes,nivelRiesgo,numeroHabitaciones);
 if(!perfil.rowCount)throw new ErrorAsignacion(409,'Esta familia ya tiene una evaluación para el proyecto. Abrí su expediente para cambiar la brigada.');
 const perfilId=perfil.rows[0].id;
 await repo.vincularBrigada(db,brigadaId,destino);
 await repo.vincularDonante(db,destino,brigada.rows[0].donante_id);
 await repo.asignarBrigada(db,perfilId,brigadaId,usuario);
 await repo.vincularCuenta(db,cuentaId,brigadaId,usuario);
 await repo.sincronizarAccesos(db,brigadaId,org);
 await repo.auditar(db,usuario,perfilId,{familiaId,brigadaId,cuentaId,proyectoId:destino});
 await db.query('COMMIT');
 return {proyectoId:destino,perfilId,brigadaId,cuentaId};
 }catch(error){await db.query('ROLLBACK');throw error;}finally{db.release();}
}
