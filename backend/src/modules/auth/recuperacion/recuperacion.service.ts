import { createHash,createHmac,randomBytes } from 'node:crypto';
import type { Pool } from 'pg';
import { hashPassword,validateNewPassword } from '../../../security/password.js';
import { AuthError } from '../auth.domain.js';
import { actualizarContrasena } from '../auth.repository.js';
import * as repo from './recuperacion.repository.js';

type Config = { origen:string; secreto:string };
type Correo = { destinatario:string; asunto:string; texto:string };
type Cuenta = {id:string;email:string;organizacion_id:string;version_credenciales:number;activo:boolean;organizacion_activa:boolean;superadministrador:boolean};
const hashToken=(token:string)=>createHash('sha256').update(token).digest('hex');
const elegible=(c:Cuenta|undefined):c is Cuenta=>!!c && c.activo && c.organizacion_activa && !c.superadministrador;
const invalido=()=>new AuthError(400,'El enlace no es válido, ha caducado o ya fue utilizado. Solicita uno nuevo.');

export function crearServicioRecuperacion(conexion:Pick<Pool,'query'|'connect'>|null,configurar:()=>Config|null,enviar:(correo:Correo)=>Promise<boolean>) {
 function contexto() {
  const config=configurar();
  if(!conexion||!config) throw new AuthError(503,'La recuperación por correo no está disponible. Contacta al administrador autorizado.');
  return {db:conexion,config};
 }
 async function permitir(db:Pick<Pool,'query'>,config:Config,clave:string,max:number) {
  const hash=createHmac('sha256',config.secreto).update('recuperacion:'+clave).digest('hex');
  const {rows}=await repo.registrarIntento(db,hash);
  return rows[0].intentos<=max;
 }
 async function solicitar(email:string,ip:string):Promise<(()=>Promise<boolean>)|null> {
  const {db,config}=contexto();
  const correo=email.trim().toLowerCase();
  if(correo.length>150||!/^\S+@[^\s@]+\.[^\s@]+$/.test(correo)) throw new AuthError(400,'Ingresa un correo electrónico válido.');
  if(!await permitir(db,config,'solicitud-ip:'+ip,12)) return null;
  if(!await permitir(db,config,'solicitud-correo:'+correo,3)) return null;
  // Limpieza fuera de la transacción de credenciales.
  await repo.depurar(db);
  const client=await db.connect();
  try {
   await client.query('BEGIN');
   const {rows}=await repo.cuentasPorCorreo(client,correo);
   const cuenta=rows.length===1?rows[0] as Cuenta:undefined;
   if(!elegible(cuenta)) {await client.query('COMMIT');return null;}
   const token=randomBytes(32).toString('base64url');
   await repo.guardarToken(client,hashToken(token),cuenta.id,cuenta.organizacion_id,cuenta.version_credenciales);
   await client.query('COMMIT');
   const enlace=config.origen+'/login#recuperacion='+token;
   return ()=>enviar({destinatario:cuenta.email,asunto:'SEMILLA - Recupera tu contraseña',texto:'Para establecer una nueva contraseña, abre este enlace: '+enlace+'\n\nCaduca en 15 minutos y solo puede utilizarse una vez. Si no solicitaste este cambio, ignora el mensaje. No compartas el enlace.'});
  } catch(error) {await client.query('ROLLBACK');throw error;} finally {client.release();}
 }
 async function restablecer(token:string,password:string,ip:string):Promise<()=>Promise<boolean>> {
  const {db,config}=contexto();
  if(!await permitir(db,config,'restablecer-ip:'+ip,20)) throw new AuthError(429,'Demasiados intentos. Inténtalo más tarde.');
  if(!/^[A-Za-z0-9_-]{43}$/.test(token)) throw invalido();
  if(password.length>256) throw new AuthError(400,'La contraseña no puede exceder 256 caracteres.');
  validateNewPassword(password);
  const hash=hashToken(token);
  const {rows}=await repo.buscarToken(db,hash);
  if(!rows.length) throw invalido();
  const client=await db.connect();
  try {
   await client.query('BEGIN');
   const resultado=await repo.bloquearCuenta(client,rows[0].usuario_id);
   const cuenta=resultado.rows[0] as Cuenta|undefined;
   if(!elegible(cuenta)) throw invalido();
   const vigente=await repo.bloquearToken(client,hash,cuenta.id,cuenta.organizacion_id,cuenta.version_credenciales);
   if(!vigente.rows.length) throw invalido();
   await actualizarContrasena(client,await hashPassword(password),cuenta.id);
   await repo.consumirTokens(client,cuenta.id);
   await repo.auditarRecuperacion(client,cuenta.id);
   await client.query('COMMIT');
   return ()=>enviar({destinatario:cuenta.email,asunto:'SEMILLA - Contraseña actualizada',texto:'Tu contraseña fue actualizada y las sesiones anteriores fueron invalidadas. Si no reconoces este cambio, contacta inmediatamente al administrador autorizado de tu organización.'});
  } catch(error) {await client.query('ROLLBACK');throw error;} finally {client.release();}
 }
 return {solicitar,restablecer};
}
