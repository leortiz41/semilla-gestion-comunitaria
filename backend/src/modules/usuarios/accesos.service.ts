import {databasePool} from '../../config/database.js';
import * as repo from './accesos.repository.js';
export class ErrorAcceso extends Error{constructor(public status:number,message:string){super(message);}}
function pool(){if(!databasePool)throw new ErrorAcceso(503,'Base de datos no disponible.');return databasePool;}
async function transaccion<T>(fn:(client:import('pg').PoolClient)=>Promise<T>){const client=await pool().connect();try{await client.query('BEGIN');const resultado=await fn(client);await client.query('COMMIT');return resultado;}catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}}
export async function configuracion(org:string,actorId:string){const db=pool();
  const [cuentas,permisos,perfiles]=await Promise.all([
   repo.consultarCuentas(db,[org]),
   repo.consultarPermisos(db),
   repo.consultarPerfiles(db,[['ADMINISTRADOR','COORDINADOR','CAMPO','FINANZAS','DONANTE'],org])
  ]);
  return {cuentas:cuentas.rows,permisos:permisos.rows,roles:perfiles.rows,yo:actorId};

}
export function permisosCuenta(org:string,actorId:string,id:string,permitidos:string[]){return transaccion(async client=>{
  const entidad=await repo.bloquearOrganizacionCuenta(client,[org]);
  const admin=await repo.verificarAdminCuenta(client,[actorId,org]);
  const usuario=await repo.bloquearUsuario(client,[id,org]);
  if(!entidad.rowCount||!admin.rowCount){throw new ErrorAcceso(403,'Administración no autorizada.');}
  if(!usuario.rowCount){throw new ErrorAcceso(404,'Usuario no disponible en tu organización.');}
  const roles=await repo.rolesUsuario(client,[id]);
  if(roles.rows.some((rolAsignado:{nombre:string})=>['SUPERADMINISTRADOR','ADMINISTRADOR'].includes(rolAsignado.nombre))){
   throw new ErrorAcceso(403,'No se pueden restringir permisos de cuentas administradoras o de plataforma.');
  }
  const base=await repo.permisosBaseUsuario(client,[id,org]);
  const disponibles=new Set(base.rows.map((permisoBase:{codigo:string})=>permisoBase.codigo));
  if(permitidos.some((codigoPermiso:string)=>!disponibles.has(codigoPermiso))){
   throw new ErrorAcceso(400,'Solo podés limitar permisos incluidos en los roles asignados.');
  }
  const anteriores=await repo.restriccionesUsuario(client,[id,org]);
  await repo.eliminarRestriccionesUsuario(client,[id,org]);
  for(const permisoBase of base.rows as {id:string;codigo:string}[]){
   if(!permitidos.includes(permisoBase.codigo))await repo.insertarRestriccionUsuario(client,[org,id,permisoBase.id,actorId]);
  }
  await repo.auditarPermisosUsuario(client,[actorId,id,JSON.stringify({restringidos:anteriores.rows.map((permisoAnterior:{codigo:string})=>permisoAnterior.codigo)}),JSON.stringify({permitidos})]);
  return {permisos:permitidos};

});}
export function estadoCuenta(org:string,actorId:string,id:string,activo:boolean){return transaccion(async client=>{
  const entidad=await repo.bloquearOrganizacionEstado(client,[org]);
  const admin=await repo.verificarAdminEstado(client,[actorId,org]);
  if(!entidad.rowCount||!admin.rowCount){throw new ErrorAcceso(403,'Administración no autorizada.');}
  const cuenta=await repo.bloquearCuenta(client,[id,org]);
  if(!cuenta.rowCount){throw new ErrorAcceso(404,'Cuenta no encontrada en tu organización.');}
  const retirada=await repo.consultarRetiro(client,[id]);
  if(retirada.rowCount){throw new ErrorAcceso(409,'Cuenta retirada: no puede reactivarse.');}
  const resultadoRolesCuenta=await repo.rolesCuenta(client,[id]);
  if(resultadoRolesCuenta.rows.some((rolAsignado:{nombre:string})=>rolAsignado.nombre==='SUPERADMINISTRADOR')){
   throw new ErrorAcceso(403,'Cuenta de plataforma protegida.');
  }
  if(!activo&&resultadoRolesCuenta.rows.some((rolAsignado:{nombre:string})=>rolAsignado.nombre==='ADMINISTRADOR')){
   const otros=await repo.contarOtrosAdministradores(client,[org,id]);
   if(!otros.rows[0].total){throw new ErrorAcceso(409,'La organización debe conservar al menos un administrador activo.');}
  }
  await repo.actualizarEstado(client,[activo,id]);
  if(!activo)await repo.revocarTokens(client,[id]);
  await repo.auditarEstado(client,[actorId,id,JSON.stringify({activo:cuenta.rows[0].activo}),JSON.stringify({activo})]);
  return {id,activo};

});}
export function permisosRol(org:string,actorId:string,nombre:string,permitidos:string[]){return transaccion(async client=>{
  const entidad=await repo.bloquearOrganizacionRol(client,[org]);
  const admin=await repo.verificarAdminRol(client,[actorId,org]);
  if(!entidad.rowCount||!admin.rowCount){throw new ErrorAcceso(403,'Administración no autorizada.');}
  const rol=await repo.consultarRol(client,[nombre]);
  if(!rol.rowCount){throw new ErrorAcceso(404,'Perfil no disponible.');}
  const id=rol.rows[0].id;
  const base=await repo.permisosBaseRol(client,[id]);
  const conjunto=new Set(base.rows.map((permisoBase:{codigo:string})=>permisoBase.codigo));
  if(permitidos.some((codigoPermiso:string)=>!conjunto.has(codigoPermiso))){
   throw new ErrorAcceso(400,'No se pueden otorgar permisos externos al perfil base.');
  }
  const anteriores=await repo.restriccionesRol(client,[org,id]);
  await repo.eliminarRestriccionesRol(client,[org,id]);
  for(const permiso of base.rows as {id:string;codigo:string}[]){
   if(!permitidos.includes(permiso.codigo))await repo.insertarRestriccionRol(client,[org,id,permiso.id,actorId]);
  }
  await repo.auditarPermisosRol(client,[actorId,id,JSON.stringify({restringidos:anteriores.rows.map((permisoAnterior:{codigo:string})=>permisoAnterior.codigo)}),
    JSON.stringify({organizacionId:org,nombre,permitidos})]);
  return {nombre,permisos:permitidos};

});}
