import { origenesPermitidos } from '../../../security/origenes.js';

export function configuracionRecuperacion(env=process.env) {
 if(env.RECUPERACION_ENABLED!=='true'||!env.RESEND_API_KEY?.trim()||!env.RESEND_FROM?.trim()) return null;
 const secreto=env.JWT_SECRET?.trim();
 if(!secreto||secreto.length<32||!env.RECUPERACION_ORIGEN) return null;
 try {
  const url=new URL(env.RECUPERACION_ORIGEN);
  const produccion=env.NODE_ENV==='production';
  if(url.username||url.password||url.pathname!=='/'||url.search||url.hash) return null;
  if(url.protocol!=='https:'&&(produccion||url.protocol!=='http:'||!['localhost','127.0.0.1','[::1]'].includes(url.hostname))) return null;
  if(!origenesPermitidos(env.FRONTEND_URL,produccion).has(url.origin)) return null;
  return {origen:url.origin,secreto};
 } catch {return null;}
}
