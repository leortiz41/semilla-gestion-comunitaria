import test from 'node:test';
import assert from 'node:assert/strict';
import escribir from 'write-excel-file/browser';
import { hojasReporte } from '../src/modulos/reportes/libroReporte.ts';

const fecha = new Date('2026-12-18T01:00:00Z');
const base = {
  institucion: 'Sal & Luz', titulo: 'Proyectos', filtros: 'Zona 1', indicadores: [],
  columnas: ['Proyecto', 'Inicio', 'Presupuesto (HNL)'],
  filas: [['=1+2', '2026-12-17', '1200.25'], ['B', '', '200']]
};

test('exporta montos, fechas y texto literal con subtotal fuera del filtro', async () => {
  const hojas = hojasReporte(base, fecha);
  const [resumen, detalle] = hojas;
  assert.equal(resumen.data.at(-1)[1].value, 1400.25);
  assert.equal(resumen.data[3][1].value, 'Zona 1');
  assert.equal(detalle.data[1][0].type, String);
  assert.equal(detalle.data[1][1].value.toISOString(), '2026-12-17T00:00:00.000Z');
  assert.equal(detalle.data[1][2].value, 1200.25);
  assert.equal(detalle.autoFilter.to.row, 3);
  assert.equal(detalle.data.at(-1)[2].value, 'SUBTOTAL(109,C2:C3)');
  const archivo = await escribir(hojas, { worker: false }).toArrayBuffer();
  assert.deepEqual([...new Uint8Array(archivo, 0, 4)], [80, 75, 3, 4]);
});

test('conserva todas las filas aunque superen el límite de impresión', () => {
  const [, detalle] = hojasReporte({ ...base, columnas: ['Comunidad', 'Zona'],
    filas: Array.from({length: 201}, (_, i) => ['Comunidad ' + i, 'Zona 1']) }, fecha);
  assert.equal(detalle.data.length, 202);
  assert.equal(detalle.data.at(-1)[0].value, 'Comunidad 200');
});

test('incluye el índice únicamente con selección y respeta el orden elegido', () => {
  const fotos = ['Taller', 'Visita'].map((v, i) => [String(i + 1), v, '2026-12-17', 'Foto', '']);
  assert.equal(hojasReporte({ ...base, fotos: [] }, fecha).length, 2);
  const [, , indice] = hojasReporte({ ...base, fotos }, fecha);
  assert.deepEqual(indice.data.slice(1).map(f => f[1].value), ['Taller', 'Visita']);
});

test('Excel financiero conserva importes numéricos y subtotales ponderados', async () => {
  const columnas = ['Proyecto','Comunidad', ...['Presupuesto','Comprometido','Registrado','Confirmado','Pendiente de confirmar','Pendiente de registrar','Saldo presupuestario','Saldo por comprometer'].map(c=>c+' (HNL)'), 'Ejecución (%)','Estado'];
  const filas = [['A','Zona 1','1000.00','500.00','300.00','250.00','50.00','200.00','750.00','500.00','25.00','Sin alertas']];
  const hojas = hojasReporte({...base,titulo:'Reporte financiero',columnas,filas},fecha);
  const [resumen,detalle] = hojas;
  assert.equal(detalle.data[1][3].value,500);
  assert.equal(detalle.data[1][10].value,.25);
  assert.equal(detalle.data[1][10].format,'0.00%');
  assert.equal(detalle.data.at(-1)[5].value,'SUBTOTAL(109,F2:F2)');
  assert.equal(detalle.autoFilter.to.row,2);
  assert.equal(resumen.data.at(-1)[1].value,.25);
  const archivo = await escribir(hojas,{worker:false}).toArrayBuffer();
  assert.deepEqual([...new Uint8Array(archivo,0,4)],[80,75,3,4]);
});
