import test from 'node:test';
import assert from 'node:assert/strict';
import { origenesPermitidos, origenPermitido } from '../src/security/origenes.js';

const locales = ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:4173', 'http://127.0.0.1:4173'];

test('CORS local autoriza desarrollo y preview sin configuración explícita', () => {
  const permitidos = origenesPermitidos(undefined, false);
  for (const origen of locales) assert.equal(origenPermitido(origen, permitidos), true);
});

test('CORS local conserva el origen configurado y permite preview', () => {
  const permitidos = origenesPermitidos('http://localhost:5173', false);
  for (const origen of locales) assert.equal(origenPermitido(origen, permitidos), true);
});

test('CORS producción no incorpora orígenes locales automáticamente', () => {
  const url = 'https://semilla-gestion-comunitaria.vercel.app';
  const permitidos = origenesPermitidos(url, true);
  assert.deepEqual([...permitidos], [url]);
  for (const origen of locales) assert.equal(origenPermitido(origen, permitidos), false);
  assert.equal(origenPermitido('https://externo.example', permitidos), false);
});

test('CORS rechaza comodines, null y orígenes similares no autorizados', () => {
  const permitidos = origenesPermitidos('*,null', false);
  for (const origen of ['*', 'null', 'http://localhost:4174', 'http://localhost.ejemplo.com:4173']) {
    assert.equal(origenPermitido(origen, permitidos), false);
  }
});

test('CORS producción sin configuración mantiene lista vacía', () => {
  assert.equal(origenesPermitidos(undefined, true).size, 0);
});
