import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../../dist/', import.meta.url));
async function archivos(dir, prefijo) {
  const resultado = [];
  for (const entrada of await readdir(dir, { withFileTypes: true })) {
    const ruta = join(dir, entrada.name);
    const url = prefijo + '/' + entrada.name;
    if (entrada.isDirectory()) resultado.push(...await archivos(ruta, url));
    else if (entrada.isFile() && !entrada.name.endsWith('.map')) resultado.push(url);
  }
  return resultado;
}
const assets = (await archivos(join(dist, 'assets'), '/assets')).sort();
if (!assets.some(x => x.endsWith('.js'))) throw new Error('PWA: no se encontraron recursos de aplicación.');
assets.push('/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/favicon.png', '/icons/apple-touch-icon.png');
const template = await readFile(join(dist, 'sw.js'), 'utf8');
const marcador = 'const BUILD = null; // __SEMILLA_BUILD__';
if (!template.includes(marcador)) throw new Error('PWA: plantilla de service worker inválida.');
const hash = createHash('sha256').update(template);
for (const ruta of ['/index.html', '/offline.html', ...assets]) {
  hash.update(ruta).update(await readFile(join(dist, ruta.slice(1))));
}
const version = hash.digest('hex').slice(0, 24);
await writeFile(join(dist, 'sw.js'), template.replace(marcador, 'const BUILD = ' + JSON.stringify({ version, assets }) + ';'));
console.log('PWA: ' + assets.length + ' recursos públicos preparados para trabajo sin conexión (' + version + ').');
