import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';

const raiz=new URL('../',import.meta.url);
const html=readFileSync(new URL('public/ayuda/index.html',raiz),'utf8');
const css=readFileSync(new URL('public/ayuda/ayuda.css',raiz),'utf8');
const enlaceManual='https://github.com/leortiz41/semilla-gestion-comunitaria/blob/develop/docs/manual.md';

test('Centro de ayuda: HTML autónomo, accesible y sin dependencias de sesión o scripts',()=>{
 assert.match(html,/<html lang="es">/);
 assert.match(html,/<meta name="viewport"/);
 assert.match(html,/<meta name="robots" content="noindex, nofollow"/);
 assert.match(html,/<main id="contenido">/);
 assert.match(html,/<nav aria-label="Índice del centro de ayuda">/);
 assert.doesNotMatch(html.replace('<a href="'+enlaceManual+'"','<a href="#manual-por-rol"'),/<(?:script|iframe|form)\b|\bon\w+\s*=|javascript:|https?:\/\//i);
 assert.doesNotMatch(css,/@import|url\s*\(/i);
 assert.match(css,/@media \(max-width: 560px\)/);
 assert.match(css,/:focus-visible/);
});

test('Centro de ayuda: enlaces y recursos locales resuelven sus destinos',()=>{
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(new Set(ids).size,ids.length);
 for(const m of html.matchAll(/\b(?:href|src)="([^"]+)"/g)){
  const ruta=m[1];
  if(ruta.startsWith('#'))assert.ok(ids.includes(ruta.slice(1)),ruta);
  else if(ruta==='/'||ruta===enlaceManual)continue;
  else assert.ok(existsSync(new URL(ruta,new URL('public/ayuda/',raiz))),ruta);
 }
 for(const id of ['acceso','roles','modulos','comunidades','proyectos','pagos','reportes','atajos','seguridad','preguntas','soporte'])assert.ok(ids.includes(id),id);
});

test('Centro de ayuda: orientación operativa, soporte y advertencias de privacidad',()=>{
 for(const termino of ['Dashboard','Comunidades','Familias','Proyectos','Mapa de Impacto','Evidencias','Pagos y contrataciones','Donantes y brigadas','Reportes','Usuarios y Superadministración','Configuración y plantillas documentales','Auditoría','Mi perfil y notificaciones','Cómo solicitar ayuda','Información para tu reporte'])assert.ok(html.includes(termino),termino);
 assert.match(html,/no recibe solicitudes automáticamente/);
 assert.match(html,/sin contraseñas/);
 assert.match(html,/no puede aprobar su propia solicitud/);
 assert.match(html,/Seguir editando o Descartar cambios/);
 assert.match(html,/ni garantiza recuperar datos no guardados/);
});

test('Centro de ayuda: acceso independiente desde encabezado, inicio de sesión y pie sin cerrar la sesión',()=>{
 const app=readFileSync(new URL('src/App.tsx',raiz),'utf8');
 const header=readFileSync(new URL('src/componentes/estructura/EncabezadoAdministrativo.tsx',raiz),'utf8');
 assert.match(header,/href="\/ayuda\/index\.html" target="_blank" rel="noopener noreferrer"/);
 assert.match(app,/href="\/ayuda\/index\.html#acceso" target="_blank" rel="noopener noreferrer"/);
 assert.match(app,/href="\/ayuda\/index\.html" target="_blank" rel="noopener noreferrer"/);
 const config=JSON.parse(readFileSync(new URL('vercel.json',raiz),'utf8'));
 assert.ok(!config.rewrites.some(r=>r.source.startsWith('/ayuda')||r.source==='/(.*)'));
});

