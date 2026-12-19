import { readdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { test } from 'node:test';

// Ejecuta el módulo ESM emitido por Vite, no el código fuente. Una dependencia
// circular entre chunks puede compilar sin errores y fallar en esta evaluación.
test('build de producción: ECharts se puede importar sin errores de inicialización', async () => {
  const directorio = new URL('../dist/assets/', import.meta.url);
  const archivos = (await readdir(directorio)).filter(nombre => /^GraficaECharts-.*\.js$/.test(nombre));
  assert.equal(archivos.length, 1, 'La gráfica debe seguir siendo un módulo diferido');
  const modulo = await import(new URL(archivos[0], directorio).href);
  assert.equal(typeof modulo.default, 'function');
});
