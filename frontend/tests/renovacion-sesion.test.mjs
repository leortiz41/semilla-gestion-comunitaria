import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { crearClienteSesion } from '../src/infraestructura/autenticacion/sesion.ts';

const api = 'https://api.semilla.example/api';
const url = api + '/familias/123/integrantes';
const sesion = (token, id = 'usuario-1', organizacion = 'org-1') => ({
  accessToken: token, expiresIn: 900,
  usuario: { id, email: 'demo@example.test', nombre: 'Demo',
    organizacion: { id: organizacion, nombre: 'Demo', slug: 'demo' },
    roles: ['ADMINISTRADOR'], permisos: [], debeCambiarContrasena: false },
});
const json = (data, status = 200) => Response.json(data, { status });
const vencido = () => json({ message: 'Token inválido o expirado.' }, 401);
const auth = (token = 'anterior') => ({ Authorization: 'Bearer ' + token });
const diferido = () => { let resolver; const promesa = new Promise(r => resolver = r); return { promesa, resolver }; };

async function cliente(transporte) {
  const c = crearClienteSesion(api, transporte);
  await c.iniciar(async () => sesion('anterior'));
  return c;
}

test('guardar integrante tras expirar: conserva método, JSON y referencia de la pantalla; renueva una vez', async () => {
  let guardados = 0, renovaciones = 0;
  const body = JSON.stringify({ primerNombre: 'Demo', parentescoId: '123' });
  const c = await cliente(async (u, init) => {
    if (u.endsWith('/refresh')) {
      renovaciones++;
      assert.equal(init.credentials, 'include');
      assert.equal(init.method, 'POST');
      return json(sesion('nuevo'));
    }
    assert.equal(init.method, 'POST');
    assert.equal(init.body, body);
    assert.equal(new Headers(init.headers).get('Content-Type'), 'application/json');
    if (new Headers(init.headers).get('Authorization') === 'Bearer anterior') return vencido();
    guardados++;
    return json({ id: 'nuevo-integrante' });
  });
  const opciones = { method: 'POST', body, headers: { ...auth(), 'Content-Type': 'application/json' } };
  assert.equal((await c.pedir(url, opciones)).status, 200);
  assert.equal((await c.pedir(url, opciones)).status, 200);
  assert.equal(guardados, 2);
  assert.equal(renovaciones, 1);
});

test('tres solicitudes vencidas simultáneas comparten una sola rotación', async () => {
  let renovaciones = 0, intentos = 0;
  const espera = diferido();
  const c = await cliente(async (u, init) => {
    if (u.endsWith('/refresh')) { renovaciones++; await espera.promesa; return json(sesion('nuevo')); }
    intentos++;
    return new Headers(init.headers).get('Authorization') === 'Bearer anterior' ? vencido() : json({});
  });
  const solicitudes = Array.from({length: 3}, () => c.pedir(url, { headers: auth() }));
  await new Promise(r => setImmediate(r));
  espera.resolver();
  assert.deepEqual((await Promise.all(solicitudes)).map(r => r.status), [200, 200, 200]);
  assert.equal(renovaciones, 1);
  assert.equal(intentos, 6);
});

test('FormData y archivos conservan el cuerpo al repetir una petición autorizada', async () => {
  const form = new FormData();
  const archivo = new Blob(['foto'], {type:'image/png'});
  form.append('archivo', archivo, 'demo.png');
  for (const body of [form, archivo]) {
    let n = 0;
    const c = await cliente(async (u, init) => {
      if (u.endsWith('/refresh')) return json(sesion('nuevo'));
      assert.equal(init.body, body);
      return ++n === 1 ? vencido() : json({});
    });
    assert.equal((await c.pedir(url, { method:'POST', headers:auth(), body })).status, 200);
    assert.equal(n, 2);
  }
});

test('403, otros 401, errores de negocio y fallos de red no se reintentan', async () => {
  for (const status of [401, 403, 409, 500]) {
    let n = 0;
    const c = await cliente(async () => { n++; return json({message:'Otro rechazo'}, status); });
    assert.equal((await c.pedir(url, {headers:auth()})).status, status);
    assert.equal(n, 1);
  }
  let n = 0;
  const c = await cliente(async () => { n++; throw Error('red'); });
  await assert.rejects(c.pedir(url, { method:'POST', headers:auth(), body:'{}' }), /red/);
  assert.equal(n, 1);
});

test('si el token nuevo también falla, no entra en un bucle', async () => {
  let n = 0, r = 0;
  const c = await cliente(async u => {
    if (u.endsWith('/refresh')) { r++; return json(sesion('nuevo')); }
    n++; return vencido();
  });
  assert.equal((await c.pedir(url, { headers:auth() })).status, 401);
  assert.equal(n, 2);
  assert.equal(r, 1);
});

test('refresh vencido no reenvía el formulario ni ejecuta cierre de sesión', async () => {
  let n = 0;
  const c = await cliente(async u => {
    if (u.endsWith('/refresh')) return json({}, 401);
    n++; return vencido();
  });
  await assert.rejects(c.pedir(url, {headers:auth(),method:'POST',body:'{}'}), /Conserva esta pantalla/);
  assert.equal(n, 1);
});

test('cambio de usuario u organización invalida la renovación; nunca reenvía datos', async () => {
  for (const otra of [sesion('nuevo','otro'), sesion('nuevo','usuario-1','otra-org')]) {
    let n = 0;
    const c = await cliente(async u => {
      if (u.endsWith('/refresh')) return json(otra);
      n++; return vencido();
    });
    await assert.rejects(c.pedir(url,{headers:auth(),method:'POST',body:'{}'}), /identidad/);
    await assert.rejects(c.renovar());
    assert.equal(n, 1);
  }
});

test('cerrar sesión durante una renovación pendiente impide reenvío y restauración tardía', async () => {
  const espera = diferido(), iniciada = diferido();
  let n = 0;
  const c = await cliente(async u => {
    if (u.endsWith('/refresh')) { iniciada.resolver(); await espera.promesa; return json(sesion('nuevo')); }
    n++; return vencido();
  });
  const solicitud = c.pedir(url, {headers:auth()});
  const rechazo = assert.rejects(solicitud);
  await iniciada.promesa;
  const cerrar = c.cerrar(async () => {});
  espera.resolver();
  await rechazo; await cerrar;
  await assert.rejects(c.pedir(url,{headers:auth()}));
  assert.equal(n, 1);
});

test('no envía bearer a un origen externo ni reutiliza el token anterior después de otro login', async () => {
  let n = 0;
  const c = await cliente(async () => { n++; return json({}); });
  await assert.rejects(c.pedir('https://externo.example/api/familias', {headers:auth()}));
  await c.iniciar(async () => sesion('otra','usuario-2'));
  await assert.rejects(c.pedir(url,{headers:auth()}));
  assert.equal(n, 0);
});

test('cancelar una solicitud durante renovación no repite la petición', async () => {
  const espera = diferido(), iniciada = diferido();
  let n = 0;
  const c = await cliente(async u => {
    if (u.endsWith('/refresh')) { iniciada.resolver(); await espera.promesa; return json(sesion('nuevo')); }
    n++; return vencido();
  });
  const control = new AbortController();
  const rechazo = assert.rejects(c.pedir(url,{headers:auth(),signal:control.signal}), { name:'AbortError' });
  await iniciada.promesa; control.abort(); espera.resolver();
  await rechazo;
  assert.equal(n, 1);
});

test('ningún módulo omite el cliente común para sus peticiones autenticadas', () => {
  const raiz = new URL('../src/', import.meta.url);
  function revisar(directorio) {
    for (const archivo of readdirSync(directorio,{withFileTypes:true})) {
      const ruta = new URL(archivo.name + (archivo.isDirectory()?'/':''), directorio);
      if (archivo.isDirectory()) revisar(ruta);
      else if (/\.tsx?$/.test(archivo.name) && !['clienteSesion.ts','sesion.ts','vistaImpresion.ts'].includes(archivo.name)) {
        assert.doesNotMatch(readFileSync(ruta,'utf8'), /\bfetch\s*\(/, ruta.pathname);
      }
    }
  }
  revisar(raiz);
});

test('restauración inicial y renovación manual mantienen la referencia de la pantalla', async () => {
  let n = 0;
  const c = crearClienteSesion(api, async (u, init) => {
    if (u.endsWith('/refresh')) return json(sesion('token-' + ++n));
    assert.equal(new Headers(init.headers).get('Authorization'), 'Bearer token-2');
    return json({});
  });
  const inicial = await c.renovar();
  const manual = await c.renovar();
  assert.equal(inicial.accessToken, 'token-1');
  assert.equal(manual.accessToken, inicial.accessToken);
  assert.equal((await c.pedir(url, {headers:auth(inicial.accessToken)})).status, 200);
});
