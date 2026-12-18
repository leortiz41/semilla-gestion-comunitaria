import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const leer = ruta => readFileSync(new URL(ruta, import.meta.url), 'utf8');
const boton = leer('../src/shared/componentes/boton/Boton.tsx');
const css = leer('../src/shared/componentes/boton/boton.css');
test('boton compartido conserva tipo seguro y bloqueo durante carga', () => {
  assert.match(boton, /type='button'/);
  assert.match(boton, /disabled=\{disabled\|\|ocupado\}/);
  assert.match(boton, /aria-busy=\{ocupado\?true:ariaBusy\}/);
});
test('variantes semanticas tienen estilo y foco visible', () => {
  for (const variante of ['primario','informativo','advertencia','destructivo','documental']) assert.ok(css.includes('[data-variante='+variante+']'));
  assert.ok(css.includes('.semilla-boton:focus-visible'));
  assert.ok(css.includes('.semilla-boton:disabled'));
});
test('indicador de carga respeta preferencia de movimiento reducido', () => {
  assert.match(css, /prefers-reduced-motion:reduce/);
  assert.ok(css.includes('.semilla-boton__carga{animation:none}'));
  assert.ok(boton.includes('className="semilla-boton__carga"'));
});
