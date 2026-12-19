import assert from 'node:assert/strict';
import test from 'node:test';
import { paginaImpresion } from '../src/componentes/documentos/paginaImpresion.ts';

test('la plantilla tiene prioridad sobre la configuración institucional', () => {
  const css = paginaImpresion({papel:'LETTER',orientacion:'portrait',margenMm:10},
    {papel:'A4',orientacion:'landscape',margen:18});
  assert.match(css,/size:A4 landscape;margin:18mm/);
  assert.match(css,/max-width:297mm;min-height:210mm/);
});

test('aplica márgenes seguros y conserva el tamaño del papel', () => {
  for (const [margenMm, esperado] of [[1,8],[50,35],[NaN,15]]) {
    assert.ok(paginaImpresion({papel:'LEGAL',margenMm}).includes('size:legal portrait;margin:'+esperado+'mm'));
  }
});
