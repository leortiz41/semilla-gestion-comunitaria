// Presentación de correo independiente del proveedor y del dominio de negocio.
// El logo es un recurso público estable, sin identificadores ni tokens.
const LOGO = 'https://semillagestion.app/icons/icon-192.png';

export type MensajeCorreo = {
  destinatario: string;
  asunto: string;
  texto: string;
  html?: string;
};

type ContenidoCorreo = {
  titulo: string;
  saludo: string;
  mensaje: string;
  accion: { etiqueta: string; url: string };
  aviso: string;
  ayuda: string;
  mostrarEnlace?: boolean;
};

function escapar(valor: string): string {
  return valor.replace(/[&<>"']/g, caracter => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[caracter]!);
}

function enlaceSeguro(valor: string): string {
  const url = new URL(valor);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.username || url.password || (url.protocol !== 'https:' && !(local && url.protocol === 'http:'))) {
    throw new Error('URL de correo no permitida');
  }
  return escapar(valor);
}

export function plantillaInstitucional(contenido: ContenidoCorreo): string {
  const { titulo, saludo, mensaje, accion, aviso, ayuda, mostrarEnlace } = contenido;
  const url = enlaceSeguro(accion.url);
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapar(titulo)}</title></head>
<body style="margin:0;padding:0;background:#f0f3ed;color:#25352b;font-family:Arial,Helvetica,sans-serif;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f0f3ed;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background:#fff;border:1px solid #dce5da;border-radius:16px;">
<tr><td style="padding:24px 28px;border-bottom:3px solid #355c3a;">
<table role="presentation" cellspacing="0" cellpadding="0"><tr><td style="padding-right:14px;"><img src="${LOGO}" alt="" width="52" height="52" style="display:block;border:0;"></td><td><strong style="font-size:22px;color:#285d3b;">SEMILLA</strong><br><span style="font-size:13px;color:#52665a;">Gestión comunitaria</span></td></tr></table>
</td></tr>
<tr><td style="padding:28px;font-size:16px;line-height:1.6;">
<h1 style="color:#285d3b;font-size:25px;line-height:1.25;margin:0 0 20px;">${escapar(titulo)}</h1>
<p style="margin:0 0 12px;">${escapar(saludo)}</p><p style="margin:0 0 24px;">${escapar(mensaje)}</p>
<table role="presentation" cellspacing="0" cellpadding="0"><tr><td bgcolor="#355c3a" style="border-radius:8px;"><a href="${url}" style="display:inline-block;padding:14px 24px;color:#fff;font-weight:bold;text-decoration:none;">${escapar(accion.etiqueta)}</a></td></tr></table>
${mostrarEnlace ? `<p style="font-size:13px;color:#52665a;overflow-wrap:anywhere;word-break:break-all;">Si el botón no funciona, copia este enlace:<br><a href="${url}" style="color:#285d3b;">${url}</a></p>` : ''}
<p style="padding:14px 16px;background:#eef4ec;border-left:3px solid #355c3a;font-size:14px;margin:24px 0 0;">${escapar(aviso)}</p>
</td></tr>
<tr><td style="padding:20px 28px;border-top:1px solid #dce5da;color:#52665a;font-size:13px;line-height:1.6;">
<a href="${enlaceSeguro(ayuda)}" style="color:#285d3b;">Centro de ayuda</a><br>SEMILLA · Plataforma de Gestión Comunitaria<br>Recursos que generan desarrollo
</td></tr></table>
</td></tr></table></body></html>`;
}
