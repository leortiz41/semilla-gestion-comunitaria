import { test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { crearHealthRouter } from '../src/modules/health/health.routes.js';
import type { DatabaseHealthStatus } from '../src/config/database.js';

type Resultado = { status: DatabaseHealthStatus; latencyMs?: number };

async function consultar(check: () => Promise<Resultado>) {
  const app = express();
  app.use(crearHealthRouter(check));
  const server = app.listen(0, '127.0.0.1');
  try {
    await once(server, 'listening');
    const { port } = server.address() as AddressInfo;
    const respuesta = await fetch(`http://127.0.0.1:${port}/api/health`);
    return { status: respuesta.status, cache: respuesta.headers.get('cache-control'), tipo: respuesta.headers.get('content-type'), body: await respuesta.json() };
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
}

for (const [estado, codigo] of [['connected', 200], ['error', 503], ['not_configured', 503]] as const) {
  test(`Health: ${estado} responde HTTP ${codigo} sin autenticación`, async () => {
    const resultado = estado === 'not_configured' ? { status: estado } : { status: estado, latencyMs: 12 };
    const respuesta = await consultar(async () => resultado);
    assert.equal(respuesta.status, codigo);
    assert.equal(respuesta.cache, 'no-store');
    assert.match(respuesta.tipo ?? '', /application\/json/);
    assert.equal(respuesta.body.status, codigo === 200 ? 'ok' : 'degraded');
    assert.equal(respuesta.body.app, 'Semilla');
    assert.deepEqual(respuesta.body.database, resultado);
    assert.ok(Number.isFinite(Date.parse(respuesta.body.timestamp)));
  });
}

test('Health: una excepción inesperada no expone secretos y responde 503', async () => {
  const respuesta = await consultar(async () => { throw new Error('credencial-ficticia'); });
  assert.equal(respuesta.status, 503);
  assert.equal(respuesta.cache, 'no-store');
  assert.deepEqual(respuesta.body.database, { status: 'error' });
  assert.ok(!JSON.stringify(respuesta.body).includes('credencial-ficticia'));
});

test('Health: solo expone campos permitidos del resultado de infraestructura', async () => {
  const resultado = { status: 'connected' as const, latencyMs: 8, secret: 'dato-ficticio' };
  const respuesta = await consultar(async () => resultado);
  assert.equal(respuesta.status, 200);
  assert.deepEqual(respuesta.body.database, { status: 'connected', latencyMs: 8 });
  assert.ok(!JSON.stringify(respuesta.body).includes('dato-ficticio'));
});
