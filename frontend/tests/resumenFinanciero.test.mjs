import test from 'node:test';
import assert from 'node:assert/strict';
import {sumarImportes,formatoFinanciero,resumenFinanciero} from '../src/modulos/reportes/resumenFinanciero.ts';
test('suma centavos exactos y conserva saldos negativos',()=>{
 assert.equal(sumarImportes([['0.10'],['0.20'],['-0.01']],0),29n);
 assert.equal(formatoFinanciero(-123456789n,'HNL'),'-L 1,234,567.89');
});
test('resume solo las filas filtradas y calcula ejecución ponderada',()=>{
 const fila=['A','C','100.00','60.00','40.00','20.00','20.00','20.00','80.00','40.00'];
 const r=resumenFinanciero([fila]);
 assert.equal(r.presupuesto,10000n);assert.equal(r.confirmado,2000n);assert.equal(r.disponible,4000n);assert.equal(r.ejecucion,20);
});
test('sin presupuesto no inventa porcentaje y rechaza importes inválidos',()=>{
 assert.equal(resumenFinanciero([]).ejecucion,null);
 assert.throws(()=>sumarImportes([['abc']],0));
});
