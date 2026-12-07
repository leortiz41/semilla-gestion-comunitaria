import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Pool } from 'pg';
import { consultarSuperadministradorVigente, consultarDashboardPlataforma,
  consultarOrganizacionesPlataforma } from '../src/modules/plataforma/plataforma.repository.js';
import {crearServicioPlataformaConPool} from '../src/modules/plataforma/plataforma.composition.js';

const usuarioId = '0be79f99-5b88-4c8c-a85a-2ad5f47563ed';

test('ADR-006 Plataforma: privilegios SUPERADMINISTRADOR vigentes en base de datos', async () => {
  const llamadas: {sql:string; args?:unknown[]}[]=[];
  const pool={ query:async(sql:string,args?:unknown[])=>{
    llamadas.push({sql,args});return {rows:[{id:1}]};
  }} as unknown as Pool;
  assert.equal(await crearServicioPlataformaConPool(pool).superadministradorVigente(usuarioId),true);
  assert.deepEqual(llamadas[0].args,[usuarioId]);
  assert.match(llamadas[0].sql,/r.nombre='SUPERADMINISTRADOR' AND r.activo/);
  assert.match(llamadas[0].sql,/o.activo/);
  assert.match(llamadas[0].sql,/u.id=\$1 AND u.activo/);
  const revocado={query:async()=>({rows:[]})} as unknown as Pool;
  assert.equal(await crearServicioPlataformaConPool(revocado).superadministradorVigente(usuarioId),false);
});

test('ADR-006 Plataforma: métricas y organizaciones conservan SQL, exclusiones y límite', async () => {
  const llamadas:string[]=[];
  const pool={query:async(sql:string)=>{llamadas.push(sql);return {rows:[]};}} as unknown as Pool;
  await consultarSuperadministradorVigente(pool,usuarioId);
  await consultarDashboardPlataforma(pool);
  await consultarOrganizacionesPlataforma(pool);
  assert.equal(llamadas.length,3);
  assert.match(llamadas[1],/RETIRAR_USUARIO_ORGANIZACION/);
  assert.match(llamadas[1],/FROM evidencias e/);
  assert.match(llamadas[1],/LIMIT 500/);
  assert.match(llamadas[2],/cantidadAdministradores/);
  assert.match(llamadas[2],/o.id AND u.activo/);
  assert.match(llamadas[2],/LIMIT 500/);
});

test('ADR-006 Plataforma: agregados respetan números y cuentas suspendidas', async () => {
  const organizaciones=[
    {id:'a',activo:true,usuariosVigentes:3,usuariosActivos:2,usuariosRetirados:1,
      comunidades:4,proyectos:5,evidencias:6},
    {id:'b',activo:false,usuariosVigentes:2,usuariosActivos:0,usuariosRetirados:2,
      comunidades:0,proyectos:1,evidencias:0},
  ];
  const pool={query:async()=>({rows:organizaciones})} as unknown as Pool;
  const resumen=await crearServicioPlataformaConPool(pool).obtenerResumenPlataforma();
  assert.deepEqual(resumen.totales,{
    organizaciones:2,activas:1,suspendidas:1,usuariosVigentes:5,
    usuariosActivos:2,usuariosRetirados:3,comunidades:4,proyectos:6,evidencias:6,
  });
  assert.equal(resumen.organizaciones,organizaciones);
});

test('ADR-006 Plataforma: listado preserva la respuesta de organizaciones', async () => {
  const rows=[{id:'a',nombre:'Comunidad A'}];
  const pool={query:async()=>({rows})} as unknown as Pool;
  assert.equal(await crearServicioPlataformaConPool(pool).listarOrganizacionesPlataforma(),rows);
});

test('ADR-006 Plataforma: rutas protegidas y SQL solo en repositorios nuevos', () => {
  const r=readFileSync(new URL('../src/modules/plataforma/plataforma.routes.ts',import.meta.url),'utf8');
  const leer=(file:string)=>readFileSync(new URL('../src/modules/plataforma/'+file,import.meta.url),'utf8');
  assert.match(r,/plataformaRouter\.use\(authenticateAccessToken, superadminActual\)/);
  assert.match(r,/plataformaRouter\.get\('\/dashboard', obtenerDashboardPlataforma\)/);
  assert.match(r,/plataformaRouter\.get\('\/organizaciones', obtenerOrganizacionesPlataforma\)/);
  for(const f of ['plataforma.middleware.ts','plataforma.controller.ts','plataforma.service.ts']){
    assert.equal(leer(f).includes('.query('),false,f);
  }
  assert.match(leer('plataforma.middleware.ts'),/debeCambiarContrasena/);
  assert.match(leer('plataforma.middleware.ts'),/SUPERADMINISTRADOR/);
});

test('ADR-006 Organizaciones: servicio usa únicamente el puerto de persistencia',async()=>{
 const {crearServicioOrganizaciones}=await import('../src/modules/plataforma/organizaciones.service.js');
 const datos={nombre:'Prueba',slug:'prueba',emailContacto:null};
 const llamadas:unknown[][]=[];
 const servicio=crearServicioOrganizaciones({
  insertarOrganizacion:async(d,actor)=>{llamadas.push([d,actor]);return {id:'org',...d,activo:true};},
  actualizarEstadoOrganizacion:async(org,activo,actor)=>{llamadas.push([org,activo,actor]);return {estado:'ACTUALIZADA',id:org,activo};},
 });
 assert.deepEqual(await servicio.crearOrganizacion(datos,'actor'),{id:'org',...datos,activo:true});
 assert.deepEqual(await servicio.cambiarEstadoOrganizacion('org',false,'actor'),{estado:'ACTUALIZADA',id:'org',activo:false});
 assert.deepEqual(llamadas,[[datos,'actor'],['org',false,'actor']]);
 const fuente=readFileSync(new URL('../src/modules/plataforma/organizaciones.service.ts',import.meta.url),'utf8');
 assert.doesNotMatch(fuente,/databasePool|config\/database|\.repository\.js|\.query\(/);
});
test('ADR-006 Organizaciones: alta y auditoría son atómicas mediante la composición',async()=>{
 const {crearPersistenciaOrganizaciones}=await import('../src/modules/plataforma/organizaciones.composition.js');
 const {crearServicioOrganizaciones}=await import('../src/modules/plataforma/organizaciones.service.js');
 const llamadas:string[]=[];
 let fallo=false;
 const cliente={query:async(sql:string)=>{
  llamadas.push(sql.trim().split(/\s+/)[0]);
  if(fallo&&sql.includes('INSERT INTO bitacora_auditoria'))throw Error('auditoria');
  return {rows:[{id:'org',nombre:'Prueba',slug:'prueba',activo:true,emailContacto:null}]};
 },release:()=>llamadas.push('RELEASE')};
 const servicio=crearServicioOrganizaciones(crearPersistenciaOrganizaciones({connect:async()=>cliente} as unknown as Pool));
 const datos={nombre:'Prueba',slug:'prueba',emailContacto:null};
 await servicio.crearOrganizacion(datos,'actor');
 assert.deepEqual(llamadas,['BEGIN','INSERT','INSERT','COMMIT','RELEASE']);
 llamadas.length=0;fallo=true;
 await assert.rejects(servicio.crearOrganizacion(datos,'actor'),/auditoria/);
 assert.deepEqual(llamadas,['BEGIN','INSERT','INSERT','ROLLBACK','RELEASE']);
});

test('ADR-006 Plataforma: servicio depende solo del contrato y agrega métricas sin infraestructura',async()=>{
 const {crearServicioPlataforma}=await import('../src/modules/plataforma/plataforma.service.js');
 const filas=[{id:'a',activo:true,usuariosVigentes:'3',proyectos:2}];
 const servicio=crearServicioPlataforma({
  consultarSuperadministradorVigente:async()=>({rows:[]}),
  consultarDashboardPlataforma:async()=>({rows:filas}),
  consultarOrganizacionesPlataforma:async()=>({rows:filas}),
 });
 const resumen=await servicio.obtenerResumenPlataforma();
 assert.equal(resumen.totales.organizaciones,1);
 assert.equal(resumen.totales.usuariosVigentes,3);
 assert.equal(resumen.totales.proyectos,2);
 assert.equal(await servicio.listarOrganizacionesPlataforma(),filas);
 const fuente=readFileSync(new URL('../src/modules/plataforma/plataforma.service.ts',import.meta.url),'utf8');
 assert.doesNotMatch(fuente,/databasePool|config\/database|\.repository\.js|\.query\(/);
});
test('ADR-006 Plataforma: servicio sin persistencia falla de forma explícita',async()=>{
 const {crearServicioPlataforma}=await import('../src/modules/plataforma/plataforma.service.js');
 await assert.rejects(crearServicioPlataforma(null).obtenerResumenPlataforma(),/Gestión de plataforma no disponible/);
 await assert.rejects(crearServicioPlataforma(null).listarOrganizacionesPlataforma(),/Gestión de plataforma no disponible/);
});
