import type { MensajeCorreo } from '../../shared/correo/plantilla-institucional.js';

// Correo transaccional compartido; cada caso de uso controla su propia habilitación.
export const ASUNTO_PAGO_APROBADO = 'SEMILLA - Solicitud de pago aprobada';

export async function enviarCorreo({destinatario,asunto,texto,html}:MensajeCorreo):Promise<boolean> {
 const clave=process.env.RESEND_API_KEY?.trim();
 const remitente=process.env.RESEND_FROM?.trim();
 if(!clave||!remitente||!destinatario) return false;
 try {
  const respuesta=await fetch('https://api.resend.com/emails',{
   method:'POST',
   headers:{Authorization:'Bearer '+clave,'Content-Type':'application/json'},
   body:JSON.stringify({from:remitente,to:[destinatario],subject:asunto,text:texto,...(html ? {html} : {})}),
   signal:AbortSignal.timeout(5000),
  });
  if(!respuesta.ok) console.warn('Correo transaccional no aceptado.',respuesta.status);
  return respuesta.ok;
 } catch {
  console.warn('No fue posible enviar el correo transaccional.');
  return false;
 }
}
export async function notificarPagoAprobado(destinatario:string):Promise<boolean> {
 if(process.env.NOTIFICACIONES_ENABLED!=='true') return false;
 return enviarCorreo({destinatario,asunto:ASUNTO_PAGO_APROBADO,texto:'Tu solicitud de pago fue aprobada. Ingresa a SEMILLA para consultar el estado.'});
}
