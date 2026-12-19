import test from 'node:test';
import assert from 'node:assert/strict';
import { construirCsv } from '../src/modulos/reportes/archivoReporte.ts';
test('CSV financiero conserva negativos, decimales y neutraliza fórmulas en texto',()=>{
 const csv=construirCsv(['Proyecto','Presupuesto (HNL)','Saldo por comprometer (HNL)','Ejecución (%)'],[['=1+2','1000.25','-20.10','102.00']]);
 assert.ok(csv.startsWith('\uFEFF'));
 assert.ok(csv.endsWith("\r\n\"'=1+2\",1000.25,-20.10,102.00"));
});
test('CSV general conserva comillas, saltos y protección de fórmulas',()=>{
 const csv=construirCsv(['Proyecto','Estado'],[['A, "B"','@SUM(1)'],['C','Activo']]);
 assert.ok(csv.includes('"A, ""B"""'));
 assert.ok(csv.includes("\"'@SUM(1)\""));
 assert.equal(csv.split('\r\n').length,3);
});
