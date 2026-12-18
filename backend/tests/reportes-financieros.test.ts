import {test} from 'node:test';
import assert from 'node:assert/strict';
import {centavos,importe,calcularFinanzas} from '../src/modules/reportes/reportes-financieros.domain.js';

test('distingue compromisos, registros y desembolsos confirmados',()=>{
  const r=calcularFinanzas({presupuesto:'100000',comprometido:'40000',reservado:'30000',confirmado:'25000'});
  assert.equal(r.saldoPresupuestario,'75000.00');
  assert.equal(r.saldoPorComprometer,'60000.00');
  assert.equal(r.pendienteConfirmar,'5000.00');
  assert.equal(r.pendienteRegistrar,'10000.00');
  assert.equal(r.ejecucionPorcentaje,'25.00');
});
test('conserva precisión monetaria y saldos negativos',()=>{
  assert.equal(importe(centavos('0.10')+centavos('0.20')),'0.30');
  assert.equal(importe(centavos('-0.01')),'-0.01');
  assert.throws(()=>centavos('1.001'));
});
test('presupuesto cero no produce un porcentaje ficticio',()=>{
  const r=calcularFinanzas({presupuesto:'0',comprometido:'10',reservado:'10',confirmado:'10'});
  assert.equal(r.ejecucionPorcentaje,null);
  assert.equal(r.sinPresupuesto,true);
  assert.equal(r.sobreejecucion,true);
  assert.equal(r.saldoPresupuestario,'-10.00');
});
test('expone inconsistencias sin ocultar diferencias',()=>{
  const r=calcularFinanzas({presupuesto:'100',comprometido:'20',reservado:'30',confirmado:'35'});
  assert.equal(r.inconsistencia,true);
  assert.equal(r.pendienteConfirmar,'-5.00');
});
