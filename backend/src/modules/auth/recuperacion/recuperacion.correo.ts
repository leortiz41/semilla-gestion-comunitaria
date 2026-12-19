import { plantillaInstitucional, type MensajeCorreo } from '../../../shared/correo/plantilla-institucional.js';

type Destino = { email: string; nombre_visible?: string | null };

function saludo(cuenta: Destino): string {
  const nombre = cuenta.nombre_visible?.trim();
  return nombre ? 'Hola, ' + nombre + '.' : 'Hola,';
}

export function correoRecuperacion(cuenta: Destino, origen: string, token: string): MensajeCorreo {
  const enlace = origen + '/login#recuperacion=' + encodeURIComponent(token);
  const ayuda = origen + '/ayuda/';
  const titulo = 'Recupera tu contraseña';
  const mensaje = 'Recibimos una solicitud para establecer una nueva contraseña de tu cuenta en SEMILLA.';
  const aviso = 'Caduca en 15 minutos y solo puede utilizarse una vez. Si no solicitaste este cambio, ignora el mensaje. No compartas el enlace.';
  return {
    destinatario: cuenta.email,
    asunto: 'SEMILLA - ' + titulo,
    texto: [saludo(cuenta), mensaje, 'Para establecer una nueva contraseña, abre este enlace: ' + enlace, aviso, 'Centro de ayuda: ' + ayuda].join('\n\n'),
    html: plantillaInstitucional({ titulo, saludo: saludo(cuenta), mensaje, accion: { etiqueta: 'Restablecer mi contraseña', url: enlace }, aviso, ayuda, mostrarEnlace: true }),
  };
}

export function correoContrasenaActualizada(cuenta: Destino, origen: string): MensajeCorreo {
  const titulo = 'Contraseña actualizada';
  const mensaje = 'Tu contraseña fue actualizada y las sesiones anteriores fueron invalidadas.';
  const aviso = 'Si no reconoces este cambio, contacta inmediatamente al administrador autorizado de tu organización.';
  const ayuda = origen + '/ayuda/';
  const acceso = origen + '/login';
  return {
    destinatario: cuenta.email,
    asunto: 'SEMILLA - ' + titulo,
    texto: [saludo(cuenta), mensaje, aviso, 'Iniciar sesión: ' + acceso, 'Centro de ayuda: ' + ayuda].join('\n\n'),
    html: plantillaInstitucional({ titulo, saludo: saludo(cuenta), mensaje, accion: { etiqueta: 'Ir a SEMILLA', url: acceso }, aviso, ayuda }),
  };
}
