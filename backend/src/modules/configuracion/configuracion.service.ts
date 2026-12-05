import {databasePool} from '../../config/database.js';
import {respuesta,type DatosConfiguracion} from './configuracion.domain.js';
import * as repo from './configuracion.repository.js';
export class ErrorConfiguracion extends Error{constructor(public status:number,message:string){super(message);}}
function pool(){if(!databasePool)throw new ErrorConfiguracion(503,'Configuración no disponible.');return databasePool;}
export async function consultar(org:string){
 const {rows}=await repo.consultarConfiguracion(pool(),org);
 if(!rows.length)throw new ErrorConfiguracion(404,'Organización no disponible.');
 return respuesta(rows[0]);
}
export async function actualizar(org:string,usuario:string,d:DatosConfiguracion,tipo:string|null,datos:string|null){
 const client=await pool().connect();
 try{
  await client.query('BEGIN');
  const actual=await repo.consultarConfiguracion(client,org);
  if(!actual.rows.length)throw new ErrorConfiguracion(404,'Organización no disponible.');
  const nuevo=await repo.guardarConfiguracion(client,org,usuario,d,tipo,datos);
  if(!nuevo.rows.length)throw Error('NO_GUARDADO');
  await repo.auditarConfiguracion(client,usuario,org,actual.rows[0],d);
  const lectura=await repo.consultarConfiguracion(client,org);
  if(!lectura.rows.length)throw Error('NO_GUARDADO');
  const resultado=respuesta(lectura.rows[0]);
  await client.query('COMMIT');
  return resultado;
 }catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}
}
