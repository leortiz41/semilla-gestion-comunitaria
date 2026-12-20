import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const jsx = readFileSync(new URL('../src/modulos/proyectos/PaginaProyectos.tsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/estilos/modulos/proyectos/proyectos.css', import.meta.url), 'utf8');

test('alta y edición de proyectos usan una cuadrícula propia; comunidad y descripción abarcan la fila', () => {
  assert.match(jsx, /className="proyecto-formulario" onSubmit=\{guardar\}/);
  assert.match(jsx, /className="proyecto-formulario__campos"/);
  assert.match(jsx, /className="proyecto-formulario__ancho-completo">Comunidad\s*<select name="comunidadId" required/);
  assert.match(jsx, /className="proyecto-formulario__ancho-completo">Descripción<textarea name="descripcion"/);
  assert.match(jsx, /className="proyecto-formulario__grupo" disabled=\{guardando\}/);
  assert.doesNotMatch(jsx, /className="donantes-campos"/);
});

test('la cuadrícula y sus controles se pueden contraer y se apilan en móviles', () => {
  assert.match(css, /\.proyecto-formulario__grupo\s*\{[^}]*min-width:\s*0/);
  assert.match(css, /\.proyecto-formulario__campos\s*\{[^}]*repeat\(2, minmax\(0, 1fr\)\)/);
  assert.match(css, /\.proyecto-formulario__campos > label,[^}]*min-width:\s*0/);
  const control = css.match(/\.proyecto-formulario__campos > label > :is\(input, select, textarea\)\s*\{([^}]+)\}/)?.[1] ?? '';
  for (const regla of [/box-sizing:\s*border-box/, /(?:^|\s)width:\s*100%/, /min-width:\s*0/, /max-width:\s*100%/]) {
    assert.match(control, regla);
  }
  assert.match(css, /\.proyecto-formulario__ancho-completo\s*\{\s*grid-column:\s*1\s*\/\s*-1/);
  assert.match(css, /@media\s*\(max-width:\s*640px\)\s*\{\s*\.proyecto-formulario__campos\s*\{\s*grid-template-columns:\s*minmax\(0, 1fr\)/);
});
