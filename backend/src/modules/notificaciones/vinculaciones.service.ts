import {randomBytes,createHash,timingSafeEqual} from 'node:crypto';
import type {Pool} from 'pg';
import * as repo from './vinculaciones.repository.js';

const hashCodigo=(codigo:string)=>createHash('sha256').update(codigo).digest('hex');
export function secretoWebhookValido(recibido:string|undefined,esperado:string|undefined){
 if(!esperado||!recibido)return false;
 const a=Buffer.from(recibido),b=Buffer.from(esperado);
 return a.length===b.length&&timingSafeEqual(a,b);
}
export function crearServicioVinculaciones(db:Pool,username:string,enviar:(chat:string,mensaje:string)=>Promise<{estado:string}> = async()=>({estado:'DESHABILITADA'})){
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
   try{
    const codigo=randomBytes(16).toString('hex');
    if(!await repo.consumirCodigo(db,hashCodigo(match[1]),String(m.chat.id),hashCodigo(codigo)))return false;
    const resultado=await enviar(String(m.chat.id),'SEMILLA: copia este código en Mi perfil → Notificaciones. Vence en 5 minutos. No lo compartas.\n'+codigo);
    return resultado.estado==='ACEPTADA';
   }
   catch(e){if((e as {code?:string}).code==='23505')return false;throw e;}
  },
  async confirmarSesion(usuario:string,org:string,codigo:unknown){
   if(typeof codigo!=='string'||!/^[0-9a-f]{32}$/.test(codigo))return false;
   try{return await repo.confirmarVinculacion(db,usuario,org,hashCodigo(codigo));}
   catch(e){if((e as {code?:string}).code==='23505')return false;throw e;}
  },
  preferencia:(usuario:string,org:string,habilitado:boolean)=>repo.cambiarPreferencia(db,usuario,org,habilitado),
  desvincular:(usuario:string,org:string)=>repo.desvincular(db,usuario,org)
 };
}
