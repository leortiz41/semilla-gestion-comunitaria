import test from 'node:test';
import assert from 'node:assert/strict';
import { calcularIndicadores } from '../src/modulos/reportes/indicadoresReporte.ts';

const cartera = { comunidades: 2, tipos: 1, estados: 2 };
const valores = indicadores => indicadores.map(i => i.valor);

test('sin informe no se presentan indicadores', () => {
  assert.deepEqual(calcularIndicadores(null, null, [], [], cartera), []);
});

test('cartera usa únicamente registros filtrados y su resumen', () => {
  assert.deepEqual(valores(calcularIndicadores('proyectos', { columnas: [] }, [['A'], ['B']], [], cartera)), [2, 2, 1, 2]);
});

test('comunidades cuenta activas y nombres distintos', () => {
  const informe = { columnas: ['Nombre', 'Municipio', 'Departamento', 'Zona', 'Estado'] };
  const filas = [['A', 'M1', 'D1', 'Z1', 'Activa'], ['B', 'M1', 'D1', 'Z1', 'Inactiva'], ['C', 'M2', 'D1', 'Z2', 'Activa']];
  assert.deepEqual(valores(calcularIndicadores('comunidades', informe, filas, [], cartera)), [3, 2, 2, 1]);
});

test('evidencias y consolidado cuentan proyectos únicos y avances validados', () => {
  const avances = [
    { proyectoId: 'A', estadoRevision: 'VALIDADO', cantidadEvidencias: 2 },
    { proyectoId: 'A', estadoRevision: 'BORRADOR', cantidadEvidencias: 1 },
    { proyectoId: 'B', estadoRevision: 'VALIDADO', cantidadEvidencias: 4 }
  ];
  for (const id of ['evidencias', 'consolidado']) {
    assert.deepEqual(valores(calcularIndicadores(id, { columnas: [] }, [], avances, cartera)), [3, 2, 2, 7]);
  }
});

test('un filtro sin coincidencias devuelve indicadores de evidencias en cero', () => {
  assert.deepEqual(valores(calcularIndicadores('evidencias', { columnas: [] }, [], [], cartera)), [0, 0, 0, 0]);
});
