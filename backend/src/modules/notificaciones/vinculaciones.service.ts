import {randomBytes,createHash,timingSafeEqual} from 'node:crypto';
import type {Pool} from 'pg';
import * as repo from './vinculaciones.repository.js';

const hashCodigo=(codigo:string)=>createHash('sha256').update(codigo).digest('hex');
export function secretoWebhookValido(recibido:string|undefined,esperado:string|undefined){
 if(!esperado||!recibido)return false;
 const a=Buffer.from(recibido),b=Buffer.from(esperado);
 return a.length===b.length&&timingSafeEqual(a,b);
}
export function crearServicioVinculaciones(db:Pool,username:string){
 return {
  estado:(usuario:string,org:string)=>repo.estadoVinculacion(db,usuario,org),
  async iniciar(usuario:string,org:string){
   if(!/^[A-Za-z0-9_]{5,32}$/.test(username))return null;
   const codigo=randomBytes(24).toString('base64url');
   if(!await repo.guardarCodigo(db,usuario,org,hashCodigo(codigo)))return null;
   return {url:'https://t.me/'+username+'?start='+codigo,expiraEnSegundos:600};
  },
  async confirmar(update:unknown){
   const m=(update as {message?:{text?:unknown;chat?:{id?:unknown;type?:unknown};from?:{id?:unknown;is_bot?:unknown}}}|null)?.message;
   if(m?.chat?.type!=='private'||m.from?.is_bot!==false||m.from.id!==m.chat.id||typeof m.chat.id!=='number'||!Number.isSafeInteger(m.chat.id)||m.chat.id<=0||typeof m.text!=='string')return false;
   const match=/^\/start ([A-Za-z0-9_-]{32})$/.exec(m.text);
   if(!match)return false;
   try{return await repo.consumirCodigo(db,hashCodigo(match[1]),String(m.chat.id));}
   catch(e){if((e as {code?:string}).code==='23505')return false;throw e;}
  },
  preferencia:(usuario:string,org:string,habilitado:boolean)=>repo.cambiarPreferencia(db,usuario,org,habilitado),
  desvincular:(usuario:string,org:string)=>repo.desvincular(db,usuario,org)
 };
}
