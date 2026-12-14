import test from 'node:test';
import assert from 'node:assert/strict';
import { eventoErrorHTTP, observabilidadHabilitada } from '../src/infrastructure/observability/sentry.js';

test('Sentry requiere activación explícita y DSN no vacío', () => {
  assert.equal(observabilidadHabilitada({}), false);
  assert.equal(observabilidadHabilitada({ SENTRY_ENABLED: 'false', SENTRY_DSN: 'example' }), false);
  assert.equal(observabilidadHabilitada({ SENTRY_ENABLED: 'true', SENTRY_DSN: ' ' }), false);
  assert.equal(observabilidadHabilitada({ SENTRY_ENABLED: 'true', SENTRY_DSN: 'example' }), true);
});

test('Sentry no genera eventos para respuestas HTTP distintas de 500', () => {
  for (const status of [200, 400, 401, 403, 404, 413]) assert.equal(eventoErrorHTTP(status), null);
});

test('Sentry genera un evento interno con lista cerrada de campos', () => {
  assert.deepEqual(eventoErrorHTTP(500), {
    message: 'Error interno HTTP del backend de Semilla',
    level: 'error',
    fingerprint: ['semilla-backend-http-500'],
    tags: { componente: 'backend', tipo: 'http_500' },
  });
});
