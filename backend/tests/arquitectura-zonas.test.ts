import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {consultarZonas,insertarZona,actualizarZona,actualizarEstadoZona} from '../src/modules/zonas/zonas.repository.js';
import type {Pool} from 'pg';
test('Zonas: router delega en controlador y conserva permisos',()=>{
 const s=readFileSync(new URL('../src/modules/zonas/zonas.routes.ts',import.meta.url),'utf8');
 assert.match(s,/zonasRouter\.get\('\/', authenticateAccessToken, requirePermission\('comunidades.ver'\), listar\)/);
 assert.match(s,/zonasRouter\.post\('\/', authenticateAccessToken, requirePermission\('comunidades.gestionar'\), crear\)/);
 assert.match(s,/zonasRouter\.patch\('\/:id', authenticateAccessToken, requirePermission\('comunidades.gestionar'\), editar\)/);
 assert.match(s,/zonasRouter\.patch\('\/:id\/estado', authenticateAccessToken, requirePermission\('comunidades.gestionar'\), cambiarEstado\)/);
 assert.doesNotMatch(s,/databasePool|\.query\(/);
});
test('Zonas: repositorio parametriza todas las operaciones por organización',async()=>{
 const llamadas:{sql:string;args:unknown[]}[]=[];
 const db={query:async(sql:string,args:unknown[])=>{llamadas.push({sql,args});return {rows:[]};}} as unknown as Pick<Pool,'query'>;
 await consultarZonas(db,'org-a');
 await insertarZona(db,'org-a','Zona 1',null);
 await actualizarZona(db,'org-a','zona-b','Zona 2',null);
 await actualizarEstadoZona(db,'org-a','zona-b',false);
 assert.equal(llamadas.length,4);
 assert.deepEqual(llamadas.map(x=>x.args),[['org-a'],['org-a','Zona 1',null],['zona-b','org-a','Zona 2',null],['zona-b','org-a',false]]);
 assert.match(llamadas[0].sql,/WHERE organizacion_id = \$1/);
 assert.match(llamadas[1].sql,/INSERT INTO zonas \(organizacion_id,/);
 for(const l of llamadas.slice(2))assert.match(l.sql,/WHERE id = \$1 AND organizacion_id = \$2/);
});
