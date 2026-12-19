import test from 'node:test';
import assert from 'node:assert/strict';
import { revisarPlantilla, valoresEvidencia } from '../src/modulos/configuracion/revisionPlantilla.ts';

test('revisa los bloques visibles sin alterar el borrador', () => {
  const formato = { titulo: 'Informe', firmas: [], campos: ['proyecto'], diseno: { bloques: [
    { tipo: 'texto', valor: 'proyecto' }, { tipo: 'foto', valor: ' ' }
  ] } };
  const original = structuredClone(formato);
  assert.equal(revisarPlantilla(formato, ['proyecto']).length, 2);
  assert.deepEqual(formato, original);
  delete formato.diseno;
  assert.deepEqual(revisarPlantilla(formato, ['proyecto']), []);
});

test('la prueba muestra fecha y cantidad sin incorporar enlaces de fotos', () => {
  const valores = valoresEvidencia({ avanceId: '1', fecha: '2026-12-18T00:00:00Z',
    cantidadEvidencias: 4, descripcion: 'Actividad registrada', url: 'privada' }, 2);
  assert.equal(valores.fecha, '2026-12-18');
  assert.equal(valores.evidencias, '2 seleccionadas de 4 registradas');
  assert.equal(valores.observaciones, 'Actividad registrada');
  assert.equal('url' in valores, false);
});
