// Correo transaccional opcional. No contiene montos ni datos de beneficiarios.
export const ASUNTO_PAGO_APROBADO = 'SEMILLA - Solicitud de pago aprobada';

export async function notificarPagoAprobado(destinatario: string): Promise<boolean> {
 const clave = process.env.RESEND_API_KEY?.trim();
 const remitente = process.env.RESEND_FROM?.trim();
 if (process.env.NOTIFICACIONES_ENABLED !== 'true' || !clave || !remitente || !destinatario) return false;
 try {
  const respuesta = await fetch('https://api.resend.com/emails', {
   method: 'POST',
   headers: {Authorization: 'Bearer ' + clave, 'Content-Type': 'application/json'},
   body: JSON.stringify({from: remitente, to: [destinatario], subject: ASUNTO_PAGO_APROBADO,
    text: 'Tu solicitud de pago fue aprobada. Ingresa a SEMILLA para consultar el estado.'}),
   signal: AbortSignal.timeout(5000),
  });
  if (!respuesta.ok) console.warn('Notificación de aprobación no entregada.', respuesta.status);
  return respuesta.ok;
 } catch {
  console.warn('No fue posible enviar la notificación de aprobación.');
  return false;
 }
}
