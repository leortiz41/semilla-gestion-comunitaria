import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Pool } from 'pg';
import { comunidadesRouter as routerModular } from '../src/modules/comunidades/comunidades.routes.js';
import { capacidadesRouter as capacidadesModular } from '../src/modules/comunidades/capacidades.routes.js';
import { necesidadesRouter as necesidadesModular } from '../src/modules/comunidades/necesidades.routes.js';
import { crearServicioComunidades } from '../src/modules/comunidades/comunidades.service.js';
import { servicioComunidades } from '../src/modules/comunidades/comunidades.composition.js';
const listarModular = servicioComunidades.listarComunidadesPorOrganizacion;
import { consultarComunidadesPorOrganizacion } from '../src/modules/comunidades/comunidades.repository.js';
import { validarMetasVision as validarMetasAnterior } from '../src/domain/metas-vision.js';
import { validarMetasVision as validarMetasModular } from '../src/modules/comunidades/metas-vision.domain.js';
import { validarNecesidad as validarNecesidadAnterior } from '../src/domain/necesidades.js';
import { validarNecesidad as validarNecesidadModular } from '../src/modules/comunidades/necesidades.domain.js';
import { validarCapacidades as validarCapacidadesModular, crearServicioCapacidades } from '../src/modules/comunidades/capacidades.service.js';
import { crearServicioExpedientes } from '../src/modules/comunidades/expedientes.service.js';
import { servicioCapacidades, servicioNecesidades } from '../src/modules/comunidades/comunidades.composition.js';
const guardarCapacidadesModular=servicioCapacidades.guardarCapacidades;
import { crearServicioNecesidades } from '../src/modules/comunidades/necesidades.service.js';
const {registrarNecesidad:registrarNecesidadModular,listarNecesidades:listarNecesidadesModular}=servicioNecesidades;

test('Módulo comunidades: rutas y servicios modulares exponen sus contratos', () => {
  assert.equal(typeof routerModular, 'function');
  const servidor = readFileSync(new URL('../src/server.ts', import.meta.url), 'utf8');
  assert.ok(servidor.includes('./modules/comunidades/comunidades.routes.js'));
  assert.equal(typeof capacidadesModular, 'function');
  assert.equal(typeof necesidadesModular, 'function');
  assert.equal(typeof listarModular, 'function');
  assert.equal(validarMetasAnterior, validarMetasModular);
  assert.equal(validarNecesidadAnterior, validarNecesidadModular);
  assert.equal(typeof validarCapacidadesModular, 'function');
  assert.equal(typeof guardarCapacidadesModular, 'function');
  assert.equal(typeof registrarNecesidadModular, 'function');
  assert.equal(typeof listarNecesidadesModular, 'function');
});

test('Módulo comunidades: el repositorio limita la consulta a la organización recibida', async () => {
  const organizacionId = 'a63f86ca-318e-492b-8bc6-d5e2700062ba';
  const fila = {
    id: 'f9e9eb43-5e5f-437f-a7d8-bc7dc288644b',
    zona_id: null,
    nombre: 'Agua Azul Rancho',
    barrio_colonia: null,
    localidad: null,
    municipio: 'Santa Cruz de Yojoa',
    departamento: 'Cortés',
    activo: true,
    nombre_zona: null,
    zona_activa: null,
  };
  let llamadas = 0;
  const pool = {
    query: async (consulta: string, parametros: unknown[]) => {
      llamadas++;
      assert.match(consulta, /WHERE c\.organizacion_id = \$1/);
      assert.deepEqual(parametros, [organizacionId]);
      return { rows: [fila] };
    },
  } as unknown as Pool;
  const registros = await consultarComunidadesPorOrganizacion(pool, organizacionId);
  assert.deepEqual(registros, [fila]);
  assert.equal(llamadas, 1);
});

test('ADR-006 Comunidades: altas, ediciones y diagnósticos delegan SQL a repositorio tenant', async () => {
  const {
    insertarComunidadBasica, actualizarComunidadBasica, actualizarEstadoComunidad,
    consultarDiagnosticoPoblacion, actualizarDiagnosticoPoblacion,
  } = await import('../src/modules/comunidades/comunidades.repository.js');
  const organizacionId = 'a63f86ca-318e-492b-8bc6-d5e2700062ba';
  const comunidadId = 'f9e9eb43-5e5f-437f-a7d8-bc7dc288644b';
  const zonaId = '676d0e2b-fd6b-4709-8d1d-fd49c72d9aab';
  const consultas: Array<{ sql: string; parametros: unknown[] }> = [];
  const pool = { query: async (sql: string, parametros: unknown[]) => {
    consultas.push({ sql, parametros }); return { rows: [], rowCount: 0 };
  } } as unknown as Pool;
  const datos = { nombre: 'Agua Azul Rancho', zonaId, municipio: 'Santa Cruz de Yojoa', departamento: 'Cortés' };
  await insertarComunidadBasica(pool, organizacionId, datos);
  await actualizarComunidadBasica(pool, organizacionId, comunidadId, datos);
  await actualizarEstadoComunidad(pool, organizacionId, comunidadId, false);
  await consultarDiagnosticoPoblacion(pool, organizacionId, comunidadId);
  await actualizarDiagnosticoPoblacion(pool, organizacionId, comunidadId, {
    poblacionAproximada: 100, viviendasAproximadas: 30,
    viviendasIntervencion: 10, tiposVivienda: null,
  });
  assert.equal(consultas.length, 5);
  for (const {sql, parametros} of consultas) {
    assert.ok(parametros.includes(organizacionId));
    assert.match(sql, /organizacion_id/);
  }
  assert.match(consultas[0].sql, /z\.organizacion_id = \$1/);
  assert.match(consultas[1].sql, /c\.organizacion_id = \$2/);
  assert.match(consultas[2].sql, /organizacion_id = \$2/);
  assert.match(consultas[3].sql, /c\.organizacion_id = \$2/);
  assert.match(consultas[4].sql, /c\.organizacion_id = \$2/);
});

test('ADR-006 Comunidades: listado y creación usan controladores sin SQL', () => {
  const raiz = '../src/modules/comunidades/';
  const routes = readFileSync(new URL(raiz + 'comunidades.routes.ts', import.meta.url), 'utf8');
  const controller = readFileSync(new URL(raiz + 'comunidades.controller.ts', import.meta.url), 'utf8');
  const service = readFileSync(new URL(raiz + 'comunidades.service.ts', import.meta.url), 'utf8');
  assert.match(routes, /requirePermission\('comunidades\.ver'\), listarComunidades\)/);
  assert.match(routes, /requirePermission\('comunidades\.gestionar'\), crearComunidad\)/);
  assert.match(routes, /requirePermission\('comunidades\.ver'\), obtenerDiagnosticoComunidad\)/);
  assert.match(routes, /requirePermission\('comunidades\.gestionar'\), guardarDiagnosticoComunidad\)/);
  assert.match(routes, /requirePermission\('comunidades\.gestionar'\), editarComunidad\)/);
  assert.match(routes, /requirePermission\('comunidades\.gestionar'\), actualizarEstadoComunidad\)/);
  assert.equal(routes.includes('editarComunidadBasica('), false);
  assert.equal(routes.includes('cambiarEstadoComunidad('), false);
  for (const nombre of ['crearExpedienteComunidad', 'consultarExpedienteComunidad', 'actualizarDiagnosticoExpediente']) {
    assert.ok(routes.includes(nombre));
    assert.ok(controller.includes('export const ' + nombre + ': RequestHandler'));
  }
  assert.equal(routes.includes('validarExpediente('), false);
  assert.equal(routes.includes('guardarExpediente('), false);
  assert.equal(routes.includes('obtenerExpediente('), false);
  assert.equal(controller.includes('.query('), false);
  assert.equal(controller.includes('comunidades.repository'), false);
  assert.equal(service.includes('INSERT INTO comunidades ('), false);
  assert.equal(service.includes('UPDATE comunidades c'), false);
  assert.equal(service.includes('INSERT INTO diagnosticos_comunitarios'), false);
});

test('ADR-006 Comunidades: expedientes, necesidades y capacidades separan ruta, controlador, servicio y SQL', () => {
  const leer = (nombre: string) =>
    readFileSync(new URL('../src/modules/comunidades/' + nombre, import.meta.url), 'utf8');
  const expedienteServicio = readFileSync(new URL('../src/modules/comunidades/expedientes.service.ts', import.meta.url), 'utf8');
  const expedienteRepo = leer('expedientes.repository.ts');
  assert.equal(expedienteServicio.includes('.query('), false);
  assert.match(expedienteRepo, /BEGIN/);
  assert.match(expedienteRepo, /ROLLBACK/);
  assert.match(expedienteRepo, /bitacora_auditoria/);
  assert.match(expedienteRepo, /organizacion_id/);
  for (const area of ['necesidades', 'capacidades']) {
    const routes = leer(area + '.routes.ts');
    const controller = leer(area + '.controller.ts');
    const service = leer(area + '.service.ts');
    const repository = leer(area + '.repository.ts');
    assert.equal(routes.includes('async (req, res)'), false, area);
    assert.equal(routes.includes('.query('), false, area);
    assert.equal(controller.includes('.query('), false, area);
    assert.equal(service.includes('.query('), false, area);
    assert.match(repository, /BEGIN/);
    assert.match(repository, /COMMIT/);
    assert.match(repository, /ROLLBACK/);
    assert.match(repository, /organizacion_id/);
    assert.match(repository, /bitacora_auditoria/);
    assert.match(routes, /requirePermission\('comunidades\.ver'\)/);
    assert.match(routes, /requirePermission\('comunidades\.gestionar'\)/);
  }
});

test('Comunidades: servicio inyectado preserva mapeo y diferencia entre diagnóstico ausente y comunidad ajena',async()=>{
 const llamadas:string[][]=[];
 const fila={id:'c1',zona_id:'z1',nombre:'Comunidad',barrio_colonia:null,localidad:null,municipio:'Municipio',departamento:'Cortés',activo:true,nombre_zona:'Zona',zona_activa:true};
 const vacio={poblacion_aproximada:null,viviendas_aproximadas:null,viviendas_intervencion:null,tipos_vivienda:null};
 const servicio=crearServicioComunidades({
  consultarComunidadesPorOrganizacion:async(org)=>{llamadas.push([org]);return [fila];},
  insertarComunidadBasica:async(org)=>{llamadas.push([org]);return null;},
  actualizarComunidadBasica:async()=>null,
  actualizarEstadoComunidad:async()=>null,
  consultarDiagnosticoPoblacion:async(org,id)=>{llamadas.push([org,id]);return org==='a'?vacio:undefined;},
  actualizarDiagnosticoPoblacion:async()=>null,
  consultarVisionesDesarrollo:async()=>undefined,
  persistirVisionDesarrollo:async()=>null,
 });
 assert.equal((await servicio.listarComunidadesPorOrganizacion('a'))[0].zonaId,'z1');
 assert.equal(await servicio.crearComunidadBasica('b',{zonaId:'z1',nombre:'X',municipio:'M',departamento:'D'}),null);
 assert.equal(await servicio.obtenerDiagnosticoPoblacionVivienda('a','c1'),null);
 assert.equal(await servicio.obtenerDiagnosticoPoblacionVivienda('b','c1'),undefined);
 assert.deepEqual(llamadas,[['a'],['b'],['a','c1'],['b','c1']]);
});
test('Comunidades: servicio principal no importa pool ni ejecuta SQL',()=>{
 const servicio=readFileSync(new URL('../src/modules/comunidades/comunidades.service.ts',import.meta.url),'utf8');
 assert.doesNotMatch(servicio,/databasePool|config\/database|\.query\(|from ['"]pg['"]/);
});

test('Comunidades: expedientes, capacidades y necesidades no dependen del pool',()=>{
 for(const nombre of ['expedientes','capacidades','necesidades']){
  const fuente=readFileSync(new URL('../src/modules/comunidades/'+nombre+'.service.ts',import.meta.url),'utf8');
  assert.doesNotMatch(fuente,/databasePool|config\/database|\.query\(|from ['"]pg['"]/);
 }
});
test('Comunidades: expedientes y capacidades conservan contexto de organización, usuario y revisión',async()=>{
 const llamadas:unknown[][]=[];
 const expedientes=crearServicioExpedientes({
  guardar:async(...args)=>{llamadas.push(args);return {id:'c1'};},
  obtener:async(...args)=>{llamadas.push(args);return null;},
 });
 assert.equal(await expedientes.obtenerExpediente('org-b','c1'),null);
 const capacidades=crearServicioCapacidades({
  consultar:async(...args)=>{llamadas.push(args);return null;},
  guardar:async(...args)=>{llamadas.push(args);return args[3];},
 });
 const datos={revision:2,organizaciones:['Patronato'],actividadesProductivas:[],productosServicios:[],observacionesOrganizaciones:'',potencialProductivo:''};
 assert.deepEqual(await capacidades.guardarCapacidades('org-a','c1','u1',datos),datos);
 assert.equal(await capacidades.obtenerCapacidades('org-b','c1'),null);
 assert.deepEqual(llamadas,[['org-b','c1'],['org-a','c1','u1',datos],['org-b','c1']]);
});
test('Comunidades: necesidades rechaza entradas inválidas antes de persistir y conserva organización',async()=>{
 let llamadas=0;
 const servicio=crearServicioNecesidades({
  consultar:async(org,id)=>{assert.equal(org,'org-b');assert.equal(id,'c1');return null;},
  insertar:async()=>{llamadas++;throw Error('No debe persistir');},
 });
 assert.equal(await servicio.listarNecesidades('org-b','c1'),null);
 await assert.rejects(servicio.registrarNecesidad('org-a','c1','u1',{} as Parameters<typeof servicio.registrarNecesidad>[3]));
 assert.equal(llamadas,0);
});
