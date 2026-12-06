import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import {
  importeValido, centavos, presupuestoDisponible,
  abonoDentroDelSaldo, solicitudTotalmentePagada,
} from '../src/domain/controles-financieros.js';

test('Dinero: importa solamente valores positivos, con dos decimales y máximo permitido',()=>{
  for(const valor of [0,-1,0.001,10.005,100000000.01,Number.POSITIVE_INFINITY,NaN,'10',null]) {
    assert.equal(importeValido(valor),false,String(valor));
  }
  for(const valor of [0.01,1,2710,10.25,100000000]) {
    assert.equal(importeValido(valor),true,String(valor));
  }
});
test('Dinero: compara centavos frente a error binario',()=>{
  assert.equal(centavos(0.1+0.2),30);
  assert.equal(presupuestoDisponible(0.3,0.1,0.2),true);
  assert.equal(presupuestoDisponible(100,90.01,10),false);
  assert.equal(presupuestoDisponible(100,90,10),true);
  assert.equal(presupuestoDisponible(0,0,10),false);
});
test('Dinero: aprobación rechaza presupuesto comprometido y abonos que exceden saldo',()=>{
  assert.equal(presupuestoDisponible(1000,900,100.01),false);
  assert.equal(presupuestoDisponible(1000,900,100),true);
  assert.equal(abonoDentroDelSaldo(2710,2000,710),true);
  assert.equal(abonoDentroDelSaldo(2710,2000,710.01),false);
  assert.equal(solicitudTotalmentePagada(2710,2000,710),true);
  assert.equal(solicitudTotalmentePagada(2710,2000,700),false);
  assert.equal(solicitudTotalmentePagada(2710,2000,710.01),false);
});

/**
 * Integración de saldos en PostgreSQL embebido: los saldos se extraen con
 * SUM sobre NUMERIC y se contrastan con las mismas reglas usadas en el flujo.
 * No realiza transacciones bancarias ni utiliza Neon.
 */
test('Integración financiera: sumar abonos de PostgreSQL, confirmar completo o rechazar exceso',async()=>{
  const db=new PGlite();
  try{
    await db.exec(`
      CREATE TABLE solicitud_demo(id integer PRIMARY KEY,monto numeric(14,2) NOT NULL);
      CREATE TABLE abono_demo(id integer PRIMARY KEY,solicitud_id integer REFERENCES solicitud_demo(id),
        monto numeric(14,2) NOT NULL,estado text NOT NULL);
      INSERT INTO solicitud_demo VALUES (1,2710.00);
      INSERT INTO abono_demo VALUES (1,1,2000.00,'CONFIRMADO'),
        (2,1,710.00,'REGISTRADO');
    `);
    const suma=await db.query<{total:number}>(`
      SELECT COALESCE(SUM(monto),0)::float8 AS total FROM abono_demo
      WHERE solicitud_id=$1 AND estado='CONFIRMADO'`,[1]);
    assert.equal(suma.rows[0].total,2000);
    assert.equal(solicitudTotalmentePagada(2710,suma.rows[0].total,710),true);
    assert.equal(abonoDentroDelSaldo(2710,suma.rows[0].total,710.01),false);
    await db.query("UPDATE abono_demo SET estado='CONFIRMADO' WHERE id=2");
    const final=await db.query<{total:number}>(`
      SELECT COALESCE(SUM(monto),0)::float8 AS total FROM abono_demo
      WHERE solicitud_id=$1 AND estado='CONFIRMADO'`,[1]);
    assert.equal(final.rows[0].total,2710);
    assert.equal(abonoDentroDelSaldo(2710,final.rows[0].total,0.01),false);
  }finally{await db.close();}
});
