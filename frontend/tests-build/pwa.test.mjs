import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

const dist = new URL('../dist/', import.meta.url);
const source = await readFile(new URL('sw.js', dist), 'utf8');
const build = JSON.parse(source.match(/^const BUILD = (\{.+\});$/m)[1]);

test('PWA: versión de compilación y todos los recursos locales existen', async () => {
  assert.match(build.version, /^[a-f0-9]{24}$/);
  assert.ok(build.assets.some(x => x.endsWith('.js')));
  assert.ok(build.assets.some(x => x.endsWith('.css')));
  for (const path of build.assets) {
    assert.match(path, /^\/(assets\/[^?]+|icons\/[^?]+|manifest\.webmanifest)$/);
    await access(new URL(path.slice(1),dist));
  }
  await access(new URL('index.html',dist));
});

test('PWA: precache público y navegación offline; no intercepta API, credenciales ni rutas ajenas', async () => {
  const eventos = {};
  const almacen = new Map();
  const cache = { addAll: async requests => { for (const r of requests) { assert.equal(r.credentials,'omit'); almacen.set(r.url, r.url); } }, match: async url => almacen.get(url) };
  const caches = { open:async()=>cache, keys:async()=>[] };
  const self = { location:{origin:'https://semilla.test'}, clients:{claim:async()=>{}}, addEventListener:(name,cb)=>eventos[name]=cb };
  runInNewContext(source,{self,caches,URL,Request:class {constructor(url,opts){this.url=url;Object.assign(this,opts)}},Response:{error:()=>null},fetch:async()=>{throw Error('offline')}});
  let espera;
  eventos.install({waitUntil:p=>espera=p}); await espera;
  assert.equal(almacen.get('/index.html'),'/index.html');
  assert.equal(almacen.size,build.assets.length+2);
  function solicitud(path,{method='GET',mode='navigate',authorization=false}={}) {
    let respuesta;
    eventos.fetch({request:{method,mode,url:new URL(path,'https://semilla.test').href,headers:{has:()=>authorization}},respondWith:p=>respuesta=p});
    return respuesta;
  }
  assert.equal(await solicitud('/proyectos'),'/index.html');
  assert.equal(await solicitud(build.assets.find(x=>x.endsWith('.js')),{mode:'cors'}),build.assets.find(x=>x.endsWith('.js')));
  assert.equal(solicitud('/api/proyectos'),undefined);
  assert.equal(solicitud('/proyectos',{authorization:true}),undefined);
  assert.equal(solicitud('/proyectos',{method:'POST'}),undefined);
  assert.equal(solicitud('https://otro.test/proyectos'),undefined);
  assert.equal(solicitud('/privado.jpg',{mode:'cors'}),undefined);
  assert.equal(solicitud('/inexistente'),undefined);
});
