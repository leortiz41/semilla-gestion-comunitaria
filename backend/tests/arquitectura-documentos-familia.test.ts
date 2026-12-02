import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import type {Pool,PoolClient} from 'pg';
import {consultarDocumentos,consultarDocumento,actualizarRevision} from '../src/modules/familias/documentos-familia.repository.js';
test('Documentos familiares: consultas restringidas a la organización',async()=>{
 const llamadas:{sql:string;args:unknown[]}[]=[];
 const db={query:async(sql:string,args:unknown[])=>{llamadas.push({sql,args});return {rows:[]};}};
 await consultarDocumentos(db as unknown as Pick<Pool,'query'>,'f','org');
 await consultarDocumento(db as unknown as Pick<Pool,'query'>,'f','org','d');
 await actualizarRevision(db as unknown as PoolClient,'f','org','d','APROBADO','','u');
 assert.deepEqual(llamadas.map(x=>x.args),[['f','org'],['f','org','d'],['f','org','d','APROBADO','','u']]);
 for(const l of llamadas)assert.match(l.sql,/c.organizacion_id=\$2/);
 assert.match(llamadas[2].sql,/d.cargado_por_usuario_id<>\$6/);
 assert.match(llamadas[2].sql,/d.estado='PENDIENTE'/);
});
test('Documentos familiares: router y controlador delegan persistencia y almacenamiento',()=>{
 for(const n of ['documentos-familia.routes.ts','documentos-familia.controller.ts']){
 const s=readFileSync(new URL('../src/modules/familias/'+n,import.meta.url),'utf8');
 assert.doesNotMatch(s,/databasePool|\.query\(|firmarObjetoR2/);
 }
});
