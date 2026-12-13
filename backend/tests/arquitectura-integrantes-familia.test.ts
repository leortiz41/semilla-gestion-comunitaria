import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import type {Pool} from 'pg';
import {datosIntegrante,validarIntegrante} from '../src/modules/familias/integrantes-familia.domain.js';
import {bloquearFamilia,bloquearMiembro,validarGrado,registrarSalida} from '../src/modules/familias/integrantes-familia.repository.js';
test('Integrantes: escolaridad admite grado cuando asiste a la escuela',()=>{
 const datos={primerNombre:'Ana',primerApellido:'Prueba',esJefeHogar:false,asisteEscuela:true,gradoEstudioId:'12345678-1234-4234-8234-123456789abc'};
 assert.equal(validarIntegrante(datosIntegrante(datos)),true);
 assert.equal(validarIntegrante(datosIntegrante({...datos,asisteEscuela:false})),false);
 assert.equal(validarIntegrante(datosIntegrante({...datos,asisteEscuela:false,gradoEstudioId:null})),true);
});
test('Integrantes: consultas críticas parametrizadas por organización',async()=>{
 const llamadas:{sql:string;args:unknown[]}[]=[];
 const db={query:async(sql:string,args:unknown[])=>{llamadas.push({sql,args});return {rows:[],rowCount:0};}} as unknown as Pick<Pool,'query'>;
 await bloquearFamilia(db,'f','org');
 await bloquearMiembro(db,'m','f','org');
 await validarGrado(db,datosIntegrante({gradoEstudioId:'g'}),'org');
 await registrarSalida(db,'m','f','org');
 assert.deepEqual(llamadas.map(x=>x.args),[['f','org'],['m','f','org'],['g','org'],['m','f','org']]);
 assert.match(llamadas[0].sql,/c.organizacion_id=\$2/);
 assert.match(llamadas[1].sql,/c.organizacion_id=\$3/);
 assert.match(llamadas[2].sql,/organizacion_id IS NULL OR organizacion_id=\$2/);
 assert.match(llamadas[3].sql,/c.organizacion_id=\$3/);
 assert.match(llamadas[3].sql,/fecha_salida=CURRENT_DATE/);
});
test('Integrantes: rutas y controladores delegan persistencia',()=>{
 for(const n of ['integrantes-familia.routes.ts','integrantes-familia.controller.ts']){
 const s=readFileSync(new URL('../src/modules/familias/'+n,import.meta.url),'utf8');
 assert.doesNotMatch(s,/databasePool|\.query\(/);
 }
});

test('Integrantes: servicio sin dependencia de PostgreSQL ni repositorio concreto',()=>{
 const s=readFileSync(new URL('../src/modules/familias/integrantes-familia.service.ts',import.meta.url),'utf8');
 assert.doesNotMatch(s,/databasePool|config\/database|from ['"]pg['"]|\.repository\.js|\.query\(/);
});

test('Integrantes: transacción confirma o revierte y libera la misma conexión',async()=>{
 const {crearDependenciasIntegrantes}=await import('../src/modules/familias/integrantes-familia.composition.js');
 const llamadas:string[]=[];
 const cliente={query:async(sql:string)=>{llamadas.push(sql);return {rows:[],rowCount:0};},release:()=>{llamadas.push('RELEASE');}};
 const pool={connect:async()=>cliente} as unknown as Pool;
 const deps=crearDependenciasIntegrantes(pool);
 assert.equal(await deps.transaccion(async()=>42),42);
 assert.deepEqual(llamadas,['BEGIN','COMMIT','RELEASE']);
 llamadas.length=0;
 await assert.rejects(deps.transaccion(async()=>{throw Error('prueba');}),/prueba/);
 assert.deepEqual(llamadas,['BEGIN','ROLLBACK','RELEASE']);
});

test('Integrantes: familia ajena o inactiva impide escrituras y revierte',async()=>{
 const {crearDependenciasIntegrantes}=await import('../src/modules/familias/integrantes-familia.composition.js');
 const {crearServicioIntegrantes,ErrorIntegrante}=await import('../src/modules/familias/integrantes-familia.service.js');
 const llamadas:{sql:string;args?:unknown[]}[]=[];
 const cliente={query:async(sql:string,args?:unknown[])=>{llamadas.push({sql,args});return {rows:[],rowCount:0};},release:()=>{llamadas.push({sql:'RELEASE'});}};
 const servicio=crearServicioIntegrantes(crearDependenciasIntegrantes({connect:async()=>cliente} as unknown as Pool));
 await assert.rejects(servicio.registrar('familia','org',datosIntegrante({})),(error:unknown)=>error instanceof ErrorIntegrante&&error.status===404);
 assert.equal(llamadas.length,4);
 assert.deepEqual(llamadas[1].args,['familia','org']);
 assert.match(llamadas[1].sql,/FOR UPDATE OF f/);
 assert.deepEqual(llamadas.map(x=>x.sql).filter(x=>!x.startsWith('SELECT')),['BEGIN','ROLLBACK','RELEASE']);
});
