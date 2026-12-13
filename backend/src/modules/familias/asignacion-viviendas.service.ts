import type {DependenciasViviendas} from './asignacion-viviendas.ports.js';
import type {AsignacionVivienda} from './asignacion-viviendas.domain.js';
export class ErrorAsignacion extends Error{constructor(public status:number,message:string){super(message);}}
export function crearServicioAsignacionViviendas(deps:DependenciasViviendas|null){
function dependencias(){if(!deps)throw new ErrorAsignacion(503,'Base no disponible.');return deps;}
async function opciones(org:string){
 const repo=dependencias().consultas;const [familias,brigadas,proyectos,cuentas]=await Promise.all([repo.familias(org),repo.brigadas(org),repo.proyectos(org),repo.cuentas(org)]);
 return {familias:familias.rows,brigadas:brigadas.rows,proyectos:proyectos.rows,cuentas:cuentas.rows};
}
async function asignar(d:AsignacionVivienda,org:string,usuario:string){
 const {familiaId,brigadaId,cuentaId,proyectoId,nombreProyecto,fechaInicio,nivelRiesgo,numeroIntegrantes,numeroHabitaciones}=d;
 return dependencias().transaccion(async repo=>{
 const familia=await repo.bloquearFamilia(familiaId,org);
 if(!familia.rowCount)throw new ErrorAsignacion(404,'Familia no disponible.');
 const brigada=await repo.bloquearBrigada(brigadaId,org);
 const cuenta=await repo.consultarCuenta(cuentaId,org);
 if(!brigada.rowCount||!cuenta.rowCount)throw new ErrorAsignacion(404,'Brigada o cuenta donante no disponible.');
 let destino:string;
 if(!proyectoId){const creado=await repo.crearProyecto(familia.rows[0].comunidad,nombreProyecto,fechaInicio);destino=creado.rows[0].id;}
 else{const existente=await repo.bloquearProyecto(proyectoId,familia.rows[0].comunidad,org);if(!existente.rowCount)throw new ErrorAsignacion(404,'Proyecto no disponible para la comunidad.');destino=proyectoId;}
 const perfil=await repo.crearPerfil(familiaId,destino,numeroIntegrantes,nivelRiesgo,numeroHabitaciones);
 if(!perfil.rowCount)throw new ErrorAsignacion(409,'Esta familia ya tiene una evaluación para el proyecto. Abrí su expediente para cambiar la brigada.');
 const perfilId=perfil.rows[0].id;
 await repo.vincularBrigada(brigadaId,destino);
 await repo.vincularDonante(destino,brigada.rows[0].donante_id);
 await repo.asignarBrigada(perfilId,brigadaId,usuario);
 await repo.vincularCuenta(cuentaId,brigadaId,usuario);
 await repo.sincronizarAccesos(brigadaId,org);
 await repo.auditar(usuario,perfilId,{familiaId,brigadaId,cuentaId,proyectoId:destino});
 return {proyectoId:destino,perfilId,brigadaId,cuentaId};
 });
}

return {opciones,asignar};
}
