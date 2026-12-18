import test from 'node:test';
import assert from 'node:assert/strict';
import { indicesFiltrados } from '../src/modulos/reportes/filtrosReporte.ts';
const informe={titulo:'Prueba',columnas:['Proyecto','Comunidad','Fecha'],filas:[['Casa','Centro','2026-12-01'],['Escuela','Norte','2026-12-15'],['Casa','Norte','2026-12-20']]};
test('combina búsqueda, comunidad y fechas inclusivas conservando índices originales',()=>{
 assert.deepEqual(indicesFiltrados(informe,' CASA ',{Comunidad:'Norte'},'2026-12-20','2026-12-20'),[2]);
});
test('rechaza intervalos invertidos y ausencia de datos',()=>{
 assert.deepEqual(indicesFiltrados(informe,'',{},'2026-12-20','2026-12-01'),[]);
 assert.deepEqual(indicesFiltrados(null,'',{},'',''),[]);
});
test('sin columna Fecha conserva el comportamiento del catálogo',()=>{
 assert.deepEqual(indicesFiltrados({titulo:'X',columnas:['Proyecto'],filas:[['Casa']]},'',{},'2026-12-01','2026-12-20'),[0]);
});
