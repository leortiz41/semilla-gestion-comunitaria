import {test} from 'node:test';
import assert from 'node:assert/strict';
import {evaluarGate,reglasBloqueantes} from '../../src/scripts/quality-gate.mjs';
const hallazgo={archivo:'backend/src/modules/demo/demo.service.ts',detalle:'../../config/database.js',linea:1};
const excepcion={...hallazgo,motivo:'Migración',responsable:'SEMILLA',retiro:'Refactor'};
function reporte(items=[]){
 const hallazgos=Object.fromEntries(reglasBloqueantes.map(g=>[g,g==='serviciosConPool'?items:[]]));
 return {hallazgos,resumen:Object.fromEntries(Object.entries(hallazgos).map(([g,v])=>[g,v.length]))};
}
const base={version:1,excepciones:{serviciosConPool:[excepcion]}};
test('acepta excepción exacta aunque cambie la línea',()=>assert.equal(evaluarGate(reporte([{...hallazgo,linea:50}]),base).aprobado,true));
test('rechaza sustitución por otro archivo con igual cantidad',()=>assert.equal(evaluarGate(reporte([{...hallazgo,archivo:'otro.ts'}]),base).infracciones.length,1));
test('rechaza duplicación de una infracción',()=>assert.equal(evaluarGate(reporte([hallazgo,hallazgo]),base).infracciones.length,1));
test('obliga retirar excepción ya resuelta',()=>assert.equal(evaluarGate(reporte(),base).resueltas.length,1));
test('aprueba cero hallazgos sin excepciones',()=>assert.equal(evaluarGate(reporte(),{version:1,excepciones:{}}).aprobado,true));
test('falla ante reporte incompleto',()=>assert.throws(()=>evaluarGate({hallazgos:{},resumen:{}},base)));
test('rechaza ciclos nuevos',()=>{const r=reporte([hallazgo]);r.hallazgos.ciclos=[['a.ts','b.ts']];r.resumen.ciclos=1;assert.equal(evaluarGate(r,base).aprobado,false);});
