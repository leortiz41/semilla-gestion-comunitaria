import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import type {Pool} from 'pg';
import {validarAsignacion} from '../src/modules/familias/asignacion-viviendas.domain.js';
import {bloquearFamilia,bloquearBrigada,consultarCuenta,bloquearProyecto,crearPerfil,sincronizarAccesos} from '../src/modules/familias/asignacion-viviendas.repository.js';
const id='12345678-1234-4234-8234-123456789abc';
const valido={familiaId:id,brigadaId:id,cuentaId:id,nombreProyecto:'Vivienda',fechaInicio:'2026-12-01',nivelRiesgo:'ALTO',numeroIntegrantes:4,numeroHabitaciones:2};
test('Viviendas: valida datos de evaluación y selección de proyecto',()=>{
 assert.ok(validarAsignacion(valido));
 assert.ok(validarAsignacion({...valido,proyectoId:id,nombreProyecto:'',fechaInicio:''}));
 for(const invalido of [{numeroIntegrantes:0},{numeroHabitaciones:51},{nivelRiesgo:'INVALIDO'},{familiaId:'otro'},{fechaInicio:''}])assert.equal(validarAsignacion({...valido,...invalido}),null);
});
test('Viviendas: consultas críticas restringidas por organización y comunidad',async()=>{
 const llamadas:{sql:string;args:unknown[]}[]=[];
 const db={query:async(sql:string,args:unknown[])=>{llamadas.push({sql,args});return {rows:[],rowCount:0};}} as unknown as Pick<Pool,'query'>;
 await bloquearFamilia(db,'f','org');
 await bloquearBrigada(db,'b','org');
 await consultarCuenta(db,'u','org');
 await bloquearProyecto(db,'p','c','org');
 await crearPerfil(db,'f','p',4,'ALTO',2);
 await sincronizarAccesos(db,'b','org');
 assert.deepEqual(llamadas.map(l=>l.args),[['f','org'],['b','org'],['u','org'],['p','c','org'],['f','p',4,'ALTO',2],['b','org']]);
 assert.match(llamadas[0].sql,/c.organizacion_id=\$2/);
 assert.match(llamadas[1].sql,/d.organizacion_id=\$2/);
 assert.match(llamadas[2].sql,/u.organizacion_id=\$2/);
 assert.match(llamadas[3].sql,/p.comunidad_id=\$2 AND c.organizacion_id=\$3/);
 assert.match(llamadas[4].sql,/ON CONFLICT \(familia_id,proyecto_id\) DO NOTHING/);
 assert.match(llamadas[5].sql,/u.organizacion_id=\$2/);
 assert.match(llamadas[5].sql,/c.organizacion_id=\$2/);
});
test('Viviendas: rutas y controladores no ejecutan SQL directamente',()=>{
 for(const n of ['asignacion-viviendas.routes.ts','asignacion-viviendas.controller.ts']){
 const s=readFileSync(new URL('../src/modules/familias/'+n,import.meta.url),'utf8');
 assert.doesNotMatch(s,/databasePool|\.query\(/);
 }
});

test('Viviendas: servicio sin dependencia directa de infraestructura',()=>{
 const fuente=readFileSync(new URL('../src/modules/familias/asignacion-viviendas.service.ts',import.meta.url),'utf8');
 assert.doesNotMatch(fuente,/databasePool|config\/database|from ['"]pg['"]|\.repository\.js|\.query\(/);
});
test('Viviendas: asignación, accesos y auditoría comparten transacción y revierten ante error',async()=>{
 const {crearDependenciasViviendas}=await import('../src/modules/familias/asignacion-viviendas.composition.js');
 const {crearServicioAsignacionViviendas}=await import('../src/modules/familias/asignacion-viviendas.service.js');
 const llamadas:{sql:string;args?:unknown[]}[]=[];
 let fallar=false;
 const cliente={query:async(sql:string,args?:unknown[])=>{
  llamadas.push({sql,args});
  if(fallar&&sql.includes('INSERT INTO bitacora_auditoria'))throw Error('auditoria');
  return {rows:[{id,comunidad:id,donante_id:id}],rowCount:1};
 },release:()=>llamadas.push({sql:'RELEASE'})};
 const servicio=crearServicioAsignacionViviendas(crearDependenciasViviendas({connect:async()=>cliente} as unknown as Pool));
 const datos=validarAsignacion(valido)!;
 assert.deepEqual(await servicio.asignar(datos,'org','actor'),{proyectoId:id,perfilId:id,brigadaId:id,cuentaId:id});
 assert.equal(llamadas[0].sql,'BEGIN');
 assert.deepEqual(llamadas[1].args,[id,'org']);
 assert.ok(llamadas.some(x=>x.sql.includes('INSERT INTO proyectos_donantes')&&x.args?.includes('org')));
 assert.match(llamadas[llamadas.length-3].sql,/INSERT INTO bitacora_auditoria/);
 assert.deepEqual(llamadas.slice(-2).map(x=>x.sql),['COMMIT','RELEASE']);
 llamadas.length=0;fallar=true;
 await assert.rejects(servicio.asignar(datos,'org','actor'),/auditoria/);
 assert.deepEqual(llamadas.slice(-2).map(x=>x.sql),['ROLLBACK','RELEASE']);
 assert.ok(!llamadas.some(x=>x.sql==='COMMIT'));
});
