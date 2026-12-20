import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

const dist = new URL('../dist/', import.meta.url);
const source = await readFile(new URL('sw.js', dist), 'utf8');

test('PWA instalable: conserva manifest y página de desconexión', async () => {
  const manifest = JSON.parse(await readFile(new URL('manifest.webmanifest', dist), 'utf8'));
  assert.ok(manifest.start_url);
  assert.ok(manifest.icons.length > 0);
  await access(new URL('offline.html', dist));
});

test('PWA: solo precache de aviso público, retiro de cachés antiguos y API sin interceptar', async () => {
  const eventos = {};
  const recursos = new Map();
  const eliminados = [];
  const cache = { add: async r => { assert.equal(r.credentials, 'omit'); recursos.set(r.url, r.url); }, match: async url => recursos.get(url) };
  const caches = { open: async () => cache, keys: async () => ['semilla-offline-v1', 'semilla-offline-piloto-anterior', 'semilla-offline-online-v3', 'otra-app'], delete: async key => eliminados.push(key) };
  const self = { location: { origin: 'https://semilla.test' }, addEventListener: (name, cb) => eventos[name] = cb };
  runInNewContext(source, { self, caches, URL, Request: class { constructor(url, opts) { this.url = url; Object.assign(this, opts); } }, Response: { error: () => null }, fetch: async () => { throw Error('offline'); } });
  let espera;
  eventos.install({ waitUntil: p => espera = p }); await espera;
  assert.deepEqual([...recursos.keys()], ['/offline.html']);
  eventos.activate({ waitUntil: p => espera = p }); await espera;
  assert.deepEqual(eliminados, ['semilla-offline-v1', 'semilla-offline-piloto-anterior']);
  function solicitar(path, { method = 'GET', mode = 'navigate', authorization = false } = {}) {
    let respuesta;
    eventos.fetch({ request: { method, mode, url: new URL(path, 'https://semilla.test').href, headers: { has: () => authorization } }, respondWith: p => respuesta = p });
    return respuesta;
  }
  assert.equal(await solicitar('/proyectos'), '/offline.html');
  assert.equal(solicitar('/api/proyectos'), undefined);
  assert.equal(solicitar('/proyectos', { authorization: true }), undefined);
  assert.equal(solicitar('/proyectos', { method: 'POST' }), undefined);
  assert.equal(solicitar('/assets/index.js', { mode: 'cors' }), undefined);
  assert.equal(solicitar('https://otro.test/proyectos'), undefined);
});
