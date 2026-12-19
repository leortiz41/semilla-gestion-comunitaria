import test from 'node:test';
import assert from 'node:assert/strict';
import { resumirCartera } from '../src/modulos/reportes/cartera.ts';

test('calcula el presupuesto de la selección desde propiedades por nombre', () => {
  const proyecto = {estado:'EN_EJECUCION', comunidad:'Centro', tipo:'Vivienda', presupuesto:'0.10'};
  const resumen = resumirCartera([proyecto, {presupuesto:'0.20', tipo:'Salud', comunidad:'Centro', estado:'EN_EJECUCION'}]);
  assert.equal(resumen.monto,'0.30');
  assert.equal(resumen.comunidades,1);
  assert.equal(resumen.tipos,2);
  assert.deepEqual(resumen.grupos,[['En ejecución',2]]);
});

test('conserva todos los estados al agrupar y evita presentar un importe incompleto', () => {
  const proyectos = Array.from({length:6}, (_,i)=>({estado:'Estado '+i, tipo:'A', comunidad:'B', presupuesto:i?'100':''}));
  const resumen = resumirCartera(proyectos);
  assert.equal(resumen.estados,6);
  assert.equal(resumen.grupos.length,4);
  assert.equal(resumen.grupos.reduce((s,[,n])=>s+n,0),6);
  assert.equal(resumen.monto,'Sin datos completos');
});
