import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';

test('Arquitectura: servidor monta routers desde módulos y no adaptadores antiguos',()=>{
 const servidor=new URL('../src/server.ts',import.meta.url);
 const codigo=readFileSync(servidor,'utf8');
 const rutas=[...codigo.matchAll(/import\s*\{[^}]+\}\s*from\s*['"](\.\/[^'"]+\.routes\.js)['"]/g)].map(m=>m[1]);
 assert.ok(rutas.length>=24,'No deben desaparecer routers durante la consolidación');
 for(const ruta of rutas){
  assert.ok(ruta.startsWith('./modules/'),ruta);
  assert.ok(existsSync(new URL(ruta.replace(/\.js$/,'.ts'),servidor)),ruta);
 }
 assert.doesNotMatch(codigo,/from\s*['"]\.\/routes\//);
});

test('Arquitectura: no existen archivos de código en carpetas globales routes y services',()=>{
 for(const carpeta of ['routes','services']){
  const url=new URL('../src/'+carpeta+'/',import.meta.url);
  assert.ok(!existsSync(url), 'Retirar carpeta heredada: '+carpeta);
 }
});
