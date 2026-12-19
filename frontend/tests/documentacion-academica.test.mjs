import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const roles = ['superadministrador', 'administrador', 'coordinador', 'campo', 'donante'];
const help = read('../public/ayuda/index.html');
const presentation = read('../public/presentacion.html');
const manual = read('../../docs/manual.md');

test('manual: cinco capturas WebP válidas y referenciadas', () => {
  for (const rol of roles) {
    assert.ok(manual.includes('(imagenes/manual/' + rol + '.webp)'));
    const image = readFileSync(new URL('../../docs/imagenes/manual/' + rol + '.webp', import.meta.url));
    assert.equal(image.subarray(0, 4).toString(), 'RIFF');
    assert.equal(image.subarray(8, 12).toString(), 'WEBP');
  }
});

test('ayuda: pasos para los cinco roles y enlaces al manual y presentación', () => {
  for (const rol of roles) assert.ok(help.includes('id="rol-' + rol + '"'));
  assert.ok(help.includes('href="#manual-por-rol"'));
  assert.ok(help.includes('/docs/manual.md"'));
  assert.ok(help.includes('href="../presentacion.html"'));
});

test('presentación: ocho secciones, 700 palabras, tres visuales y archivo autocontenido', () => {
  const sections = [...presentation.matchAll(/<section\s+id="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(sections, ['problema', 'solucion', 'funcionalidades', 'arquitectura', 'tecnologias', 'manual', 'cliente', 'autor']);
  const words = presentation.replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<svg[\s\S]*?<\/svg>/gi, '').replace(/<[^>]+>/g, ' ').trim().split(/\s+/);
  assert.ok(words.length >= 700, 'palabras: ' + words.length);
  assert.ok((presentation.match(/<svg\b/g) ?? []).length >= 3);
  assert.doesNotMatch(presentation, /<script\b|<link\b|@import\b/i);
  for (const match of presentation.matchAll(/<(?:img|source)\b[^>]*\bsrc=["']([^"']+)/gi)) assert.ok(match[1].startsWith('data:'));
  assert.ok(presentation.includes('LEARN-CAP-4EC8DB14'));
  assert.ok(presentation.includes('https://semilla-gestion-comunitaria.vercel.app'));
  assert.ok(presentation.includes('https://github.com/leortiz41/semilla-gestion-comunitaria'));
});
