import test from 'node:test';
import assert from 'node:assert/strict';
import { cifrarTrabajo, derivarClave, descifrarTrabajo, mismaCuenta, puedeRegistrarOffline, VIGENCIA_OFFLINE_MS } from '../src/infraestructura/offline/boveda.ts';
import { construirBorrador, puedePrepararTrabajoOffline } from '../src/infraestructura/offline/borradores.ts';

const actividad = { id: 'a', nombre: 'Actividad asignada', metaCantidad: 10, unidadMedida: 'viviendas' };
const trabajo = { usuarioId: 'u1', organizacionId: 'o1', proyectoId: 'p1', proyecto: 'Proyecto de prueba', actividades: [actividad], venceEn: 1000 + VIGENCIA_OFFLINE_MS, borradores: [] };
const datos = { fecha: '2026-12-19', valor: '2', descripcion: 'Avance registrado', observaciones: '' };
test('bóveda cifra registros, no usa la frase como clave directa y rechaza frase incorrecta o modificación', async () => {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const clave = await derivarClave('frase de prueba larga', salt);
  const cifrado = await cifrarTrabajo(trabajo, clave, salt);
  const segundo = await cifrarTrabajo(trabajo, clave, salt);
  assert.notDeepEqual(cifrado.iv, segundo.iv);
  assert.ok(!Buffer.from(cifrado.contenido).includes('Proyecto de prueba'));
  assert.deepEqual(await descifrarTrabajo(cifrado, clave), trabajo);
  await assert.rejects(descifrarTrabajo(cifrado, await derivarClave('otra frase de prueba', salt)));
  const alterado = new Uint8Array(cifrado.contenido.slice(0));
  alterado[0] ^= 1;
  await assert.rejects(descifrarTrabajo({...cifrado, contenido: alterado.buffer}, clave));
});
test('el permiso local exige cuenta y organización coincidentes y vence a las 24 horas', () => {
  assert.ok(mismaCuenta(trabajo, {id:'u1',organizacion:{id:'o1'}}));
  assert.ok(!mismaCuenta(trabajo, {id:'u1',organizacion:{id:'o2'}}));
  assert.ok(!mismaCuenta(trabajo, {id:'u2',organizacion:{id:'o1'}}));
  assert.ok(puedeRegistrarOffline(trabajo, true, trabajo.venceEn-1));
  assert.ok(!puedeRegistrarOffline(trabajo, true, trabajo.venceEn));
  assert.ok(!puedeRegistrarOffline(trabajo, false, 1000));
});
test('solo CAMPO con permisos vigentes puede preparar una jornada', () => {
  const u = {id:'u1',organizacion:{id:'o1'},roles:['CAMPO'],permisos:['proyectos.ver','actividades.avance.gestionar'],debeCambiarContrasena:false};
  assert.ok(puedePrepararTrabajoOffline(u));
  for (const cambio of [{roles:['DONANTE']},{roles:['CAMPO','SUPERADMINISTRADOR']},{permisos:['proyectos.ver']},{debeCambiarContrasena:true}]) assert.ok(!puedePrepararTrabajoOffline({...u,...cambio}));
});
test('borrador respeta tipo de meta, descripción y clave estable para reintentos', () => {
  const id = crypto.randomUUID();
  assert.deepEqual(construirBorrador(actividad, datos, id), { claveIdempotencia:id, fecha:datos.fecha, descripcion:datos.descripcion, observaciones:null, porcentajeAvance:null, cantidadReportada:2 });
  assert.throws(()=>construirBorrador(actividad,{...datos,valor:'0'},id));
  assert.throws(()=>construirBorrador(actividad,{...datos,valor:'2.1234'},id));
  const cualitativa = {...actividad,metaCantidad:null};
  assert.throws(()=>construirBorrador(cualitativa,datos,id));
  assert.equal(construirBorrador(cualitativa,{...datos,observaciones:'Justificación'},id).porcentajeAvance,2);
});

import { procesarPendientes } from '../src/infraestructura/offline/borradores.ts';
const b1 = { actividadId: 'a', datos: construirBorrador(actividad,datos,'uuid-1'), estado:'PENDIENTE' };
const b2 = { actividadId: 'a', datos: construirBorrador(actividad,datos,'uuid-2'), estado:'PENDIENTE' };
test('cola: conserva UUID y confirmación local antes del envío siguiente', async () => {
  const eventos = [];
  let estado = {...trabajo,borradores:[b1,b2]};
  await procesarPendientes(estado,new Set(['a']),async b=>{eventos.push(b.datos.claveIdempotencia); return {id:'servidor-'+b.datos.claveIdempotencia};},async t=>{estado=t;eventos.push('guardado');},()=>false);
  assert.deepEqual(eventos,['uuid-1','guardado','uuid-2','guardado']);
  assert.deepEqual(estado.borradores.map(b=>b.estado),['SINCRONIZADO','SINCRONIZADO']);
  let llamadas=0;
  await procesarPendientes(estado,new Set(['a']),async()=>{llamadas++;return {id:'x'};},async()=>{},()=>false);
  assert.equal(llamadas,0);
});
test('cola: corte de red no cambia pendientes y reintento reutiliza UUID', async () => {
  let estado={...trabajo,borradores:[b1,b2]}, id;
  await assert.rejects(procesarPendientes(estado,new Set(['a']),async b=>{id=b.datos.claveIdempotencia;throw new TypeError('network');},async t=>{estado=t;},()=>false));
  assert.equal(estado.borradores[0].estado,'PENDIENTE');
  await procesarPendientes(estado,new Set(['a']),async b=>{if(b===b1)assert.equal(b.datos.claveIdempotencia,id);return {id:'servidor'};},async t=>{estado=t;},()=>false);
});
test('cola: conflicto 409 o actividad reasignada se conserva en revisión, sin reenviar el resto', async () => {
  for (const asignadas of [new Set(),new Set(['a'])]) {
    let estado={...trabajo,borradores:[b1,b2]}, llamadas=0;
    const resultado=await procesarPendientes(estado,asignadas,async()=>{llamadas++;throw {status:409};},async t=>{estado=t;},e=>e.status===409);
    assert.equal(resultado.revisionPendiente,true);
    assert.equal(llamadas,asignadas.size);
    assert.deepEqual(estado.borradores.map(b=>b.estado),['REVISAR','PENDIENTE']);
  }
});
