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
