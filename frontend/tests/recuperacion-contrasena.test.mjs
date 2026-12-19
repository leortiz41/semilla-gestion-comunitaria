import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
const app=readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8');
const api=readFileSync(new URL('../src/lib/api.ts',import.meta.url),'utf8');
const formulario=readFileSync(new URL('../src/modulos/autenticacion/recuperacion/RecuperarContrasena.tsx',import.meta.url),'utf8');
test('recuperación: enlace accesible y token en memoria sin almacenamiento persistente',()=>{
 assert.match(app,/¿Olvidaste tu contraseña\?/);
 assert.match(app,/URLSearchParams\(window.location.hash.slice\(1\)\)/);
 assert.match(app,/if\(recuperacionActiva.current\)\s*\{\s*window.history.replaceState/);
 assert.doesNotMatch(formulario,/localStorage|sessionStorage/);
 assert.match(api,/request\('\/auth\/restablecer-contrasena',\{method:'POST',body:JSON.stringify\(\{token,contrasena\}\)/);
});
test('recuperación: confirmar contraseña, autocompletado y estados accesibles',()=>{
 assert.match(formulario,/nueva!==confirmacion/);
 assert.equal((formulario.match(/autoComplete="new-password"/g)||[]).length,2);
 assert.match(formulario,/role="alert"/);
 assert.match(formulario,/role="status"/);
 assert.match(formulario,/disabled=\{ocupado\}/);
});
