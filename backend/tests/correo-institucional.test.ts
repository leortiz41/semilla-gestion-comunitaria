import { test } from 'node:test';
import assert from 'node:assert/strict';
import { correoRecuperacion, correoContrasenaActualizada } from '../src/modules/auth/recuperacion/recuperacion.correo.js';
import { plantillaInstitucional } from '../src/shared/correo/plantilla-institucional.js';
import { enviarCorreo, notificarPagoAprobado } from '../src/infrastructure/notifications/correo.service.js';

const origen = 'https://semillagestion.app';
const cuenta = { email: 'cuenta@example.test', nombre_visible: '<img src=x onerror="alert(1)"> & Ana' };
const token = 'X'.repeat(43);

test('recuperación: HTML y texto plano enlazan al mismo origen y token; nombre escapado', () => {
  const correo = correoRecuperacion(cuenta, origen, token);
  const enlace = origen + '/login#recuperacion=' + token;
  assert.equal(correo.destinatario, cuenta.email);
  assert.match(correo.asunto, /Recupera tu contraseña/);
  assert.ok(correo.texto.includes(enlace));
  assert.ok(correo.html!.includes('href="' + enlace + '"'));
  assert.match(correo.html!, /Restablecer mi contraseña/);
  assert.match(correo.html!, /&lt;img src=x onerror=&quot;alert\(1\)&quot;&gt; &amp; Ana/);
  assert.ok(!correo.html!.includes(cuenta.nombre_visible));
  for (const frase of ['15 minutos', 'una vez', 'No compartas el enlace']) {
    assert.ok(correo.html!.includes(frase));
    assert.ok(correo.texto.includes(frase));
  }
  assert.ok(correo.html!.includes(origen + '/ayuda/'));
  assert.ok(correo.html!.includes(origen + '/icons/icon-192.png'));
});

test('confirmación de cambio: aviso y acceso sin enlace de recuperación; saludo sin perfil', () => {
  const correo = correoContrasenaActualizada({ email: cuenta.email }, origen);
  assert.equal(correo.asunto, 'SEMILLA - Contraseña actualizada');
  assert.match(correo.texto, /^Hola,/);
  assert.match(correo.html!, /sesiones anteriores fueron invalidadas/);
  assert.match(correo.html!, /administrador autorizado/);
  assert.ok(correo.html!.includes('href="' + origen + '/login"'));
  assert.doesNotMatch(correo.html! + correo.texto, /#recuperacion=/);
});

test('plantilla: rechaza esquemas inseguros y HTTP remoto, admite localhost de desarrollo', () => {
  const contenido = { titulo: 'Prueba', saludo: 'Hola', mensaje: 'Mensaje', aviso: 'Aviso', ayuda: origen + '/ayuda/', accion: { etiqueta: 'Ir', url: '' } };
  for (const url of ['javascript:alert(1)', 'http://externo.example.test', 'https://user:pass@semillagestion.app']) {
    assert.throws(() => plantillaInstitucional({ ...contenido, accion: { etiqueta: 'Ir', url } }), /URL de correo no permitida/);
  }
  assert.match(correoRecuperacion(cuenta, 'http://localhost:5173', token).html!, /http:\/\/localhost:5173\/login#recuperacion=/);
});

test('transporte: envía ambas versiones y mantiene compatibilidad de correo de pagos', async (t) => {
  const variables = ['RESEND_API_KEY', 'RESEND_FROM', 'NOTIFICACIONES_ENABLED'] as const;
  const anterior = variables.map(clave => process.env[clave]);
  t.after(() => variables.forEach((clave, i) => {
    if (anterior[i] === undefined) delete process.env[clave];
    else process.env[clave] = anterior[i];
  }));
  process.env.RESEND_API_KEY = 'fake';
  process.env.RESEND_FROM = 'SEMILLA <test@example.test>';
  process.env.NOTIFICACIONES_ENABLED = 'true';
  const cuerpos: Record<string, unknown>[] = [];
  t.mock.method(globalThis, 'fetch', async (_url: string, init: RequestInit) => {
    cuerpos.push(JSON.parse(init.body as string));
    return new Response(null, { status: 200 });
  });
  const correo = correoRecuperacion(cuenta, origen, token);
  assert.equal(await enviarCorreo(correo), true);
  assert.equal(cuerpos[0].html, correo.html);
  assert.equal(cuerpos[0].text, correo.texto);
  assert.deepEqual(cuerpos[0].to, [cuenta.email]);
  assert.equal(await notificarPagoAprobado(cuenta.email), true);
  assert.equal('html' in cuerpos[1], false);
  assert.match(String(cuerpos[1].text), /solicitud de pago fue aprobada/);
});
