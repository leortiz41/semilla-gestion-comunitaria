import type {PersistenciaAccesos} from './accesos.ports.js';
export class ErrorAcceso extends Error{constructor(public status:number,message:string){super(message);}}
export function crearServicioAccesos(persistencia:PersistenciaAccesos|null){
function disponible(){if(!persistencia)throw new ErrorAcceso(503,'Base de datos no disponible.');return persistencia;}
async function configuracion(org:string,actorId:string){const db=disponible();
  const [cuentas,permisos,perfiles]=await Promise.all([
   db.consultarCuentas([org]),
   db.consultarPermisos(),
   db.consultarPerfiles([['ADMINISTRADOR','COORDINADOR','CAMPO','FINANZAS','DONANTE'],org])
  ]);
  return {cuentas:cuentas.rows,permisos:permisos.rows,roles:perfiles.rows,yo:actorId};

}
function permisosCuenta(org:string,actorId:string,id:string,permitidos:string[]){return disponible().transaccion(async client=>{
  const entidad=await client.bloquearOrganizacionCuenta([org]);
  const admin=await client.verificarAdminCuenta([actorId,org]);
  const usuario=await client.bloquearUsuario([id,org]);
  if(!entidad.rowCount||!admin.rowCount){throw new ErrorAcceso(403,'Administración no autorizada.');}
  if(!usuario.rowCount){throw new ErrorAcceso(404,'Usuario no disponible en tu organización.');}
  const roles=await client.rolesUsuario([id]);
  if(roles.rows.some((rolAsignado:{nombre:string})=>['SUPERADMINISTRADOR','ADMINISTRADOR'].includes(rolAsignado.nombre))){
   throw new ErrorAcceso(403,'No se pueden restringir permisos de cuentas administradoras o de plataforma.');
  }
  const base=await client.permisosBaseUsuario([id,org]);
  const disponibles=new Set(base.rows.map((permisoBase:{codigo:string})=>permisoBase.codigo));
  if(permitidos.some((codigoPermiso:string)=>!disponibles.has(codigoPermiso))){
   throw new ErrorAcceso(400,'Solo podés limitar permisos incluidos en los roles asignados.');
  }
  const anteriores=await client.restriccionesUsuario([id,org]);
  await client.eliminarRestriccionesUsuario([id,org]);
  for(const permisoBase of base.rows as {id:string;codigo:string}[]){
   if(!permitidos.includes(permisoBase.codigo))await client.insertarRestriccionUsuario([org,id,permisoBase.id,actorId]);
  }
  await client.auditarPermisosUsuario([actorId,id,JSON.stringify({restringidos:anteriores.rows.map((permisoAnterior:{codigo:string})=>permisoAnterior.codigo)}),JSON.stringify({permitidos})]);
  return {permisos:permitidos};

});}
function estadoCuenta(org:string,actorId:string,id:string,activo:boolean){return disponible().transaccion(async client=>{
  const entidad=await client.bloquearOrganizacionEstado([org]);
  const admin=await client.verificarAdminEstado([actorId,org]);
  if(!entidad.rowCount||!admin.rowCount){throw new ErrorAcceso(403,'Administración no autorizada.');}
  const cuenta=await client.bloquearCuenta([id,org]);
  if(!cuenta.rowCount){throw new ErrorAcceso(404,'Cuenta no encontrada en tu organización.');}
  const retirada=await client.consultarRetiro([id]);
  if(retirada.rowCount){throw new ErrorAcceso(409,'Cuenta retirada: no puede reactivarse.');}
  const resultadoRolesCuenta=await client.rolesCuenta([id]);
  if(resultadoRolesCuenta.rows.some((rolAsignado:{nombre:string})=>rolAsignado.nombre==='SUPERADMINISTRADOR')){
   throw new ErrorAcceso(403,'Cuenta de plataforma protegida.');
  }
  if(!activo&&resultadoRolesCuenta.rows.some((rolAsignado:{nombre:string})=>rolAsignado.nombre==='ADMINISTRADOR')){
   const otros=await client.contarOtrosAdministradores([org,id]);
   if(!otros.rows[0].total){throw new ErrorAcceso(409,'La organización debe conservar al menos un administrador activo.');}
  }
  await client.actualizarEstado([activo,id]);
  if(!activo)await client.revocarTokens([id]);
  await client.auditarEstado([actorId,id,JSON.stringify({activo:cuenta.rows[0].activo}),JSON.stringify({activo})]);
  return {id,activo};

});}
function permisosRol(org:string,actorId:string,nombre:string,permitidos:string[]){return disponible().transaccion(async client=>{
  const entidad=await client.bloquearOrganizacionRol([org]);
  const admin=await client.verificarAdminRol([actorId,org]);
  if(!entidad.rowCount||!admin.rowCount){throw new ErrorAcceso(403,'Administración no autorizada.');}
  const rol=await client.consultarRol([nombre]);
  if(!rol.rowCount){throw new ErrorAcceso(404,'Perfil no disponible.');}
  const id=rol.rows[0].id;
  const base=await client.permisosBaseRol([id]);
  const conjunto=new Set(base.rows.map((permisoBase:{codigo:string})=>permisoBase.codigo));
  if(permitidos.some((codigoPermiso:string)=>!conjunto.has(codigoPermiso))){
   throw new ErrorAcceso(400,'No se pueden otorgar permisos externos al perfil base.');
  }
  const anteriores=await client.restriccionesRol([org,id]);
  await client.eliminarRestriccionesRol([org,id]);
  for(const permiso of base.rows as {id:string;codigo:string}[]){
   if(!permitidos.includes(permiso.codigo))await client.insertarRestriccionRol([org,id,permiso.id,actorId]);
  }
  await client.auditarPermisosRol([actorId,id,JSON.stringify({restringidos:anteriores.rows.map((permisoAnterior:{codigo:string})=>permisoAnterior.codigo)}),
    JSON.stringify({organizacionId:org,nombre,permitidos})]);
  return {nombre,permisos:permitidos};

});}

return {configuracion,permisosCuenta,estadoCuenta,permisosRol};
}
