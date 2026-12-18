import test from 'node:test';
import assert from 'node:assert/strict';
import { prepararDocumentoFinanciero } from '../src/modulos/reportes/documentoFinanciero.ts';
test('PDF financiero conserva cifras y todas las columnas en bloques compactos',()=>{
 const filas=[['A','Comunidad','1000.00','500.00','300.00','250.00','50.00','200.00','750.00','500.00','25.00','Sin alertas']];
 const d=prepararDocumentoFinanciero(filas,'HNL');
 assert.deepEqual(d.cifras[0],['Presupuesto asignado','L 1,000.00']);
 assert.equal(d.cifras[5][1],'25.00%');
 assert.deepEqual([...new Set(d.grupos.flatMap(g=>g.indices))].sort((a,b)=>a-b),Array.from({length:12},(_,i)=>i));
 assert.ok(d.grupos.every(g=>g.indices.length<=6));
 assert.equal(d.grupos[1].filas[0][1],'L 300.00');
 assert.equal(d.grupos[2].filas[0][2],'Sin alertas');
});
test('PDF financiero sin presupuesto no inventa porcentaje',()=>{
 const d=prepararDocumentoFinanciero([['A','B',...Array(8).fill('0.00'),'','Sin presupuesto']],'HNL');
 assert.equal(d.cifras[5][1],'Sin presupuesto');
 assert.equal(d.grupos[0].filas[0][5],'—');
});
