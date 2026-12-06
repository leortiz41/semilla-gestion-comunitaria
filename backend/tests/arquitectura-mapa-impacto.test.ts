import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import type {Pool} from 'pg';
import {validarPaneles,validarNodos} from '../src/modules/mapa-impacto/mapa-impacto.domain.js';
import {consultarProyecto,consultarFoto,leerPreferencias,guardarPreferencias} from '../src/modules/mapa-impacto/mapa-impacto.repository.js';

test('Mapa: paneles válidos y posiciones fuera de límites',()=>{
 const paneles=[{id:'diagrama',x:0,y:0,w:8,h:6},{id:'detalle',x:8,y:0,w:4,h:6}];
 assert.equal(validarPaneles(paneles),true);
 assert.equal(validarPaneles([paneles[0],paneles[0]]),false);
 assert.equal(validarPaneles([paneles[0],{...paneles[1],w:5}]),false);
});
test('Mapa: nodos inválidos y coordenadas fuera de límites se rechazan',()=>{
 const id='proyecto:12345678-1234-4234-8234-123456789abc';
 assert.equal(validarNodos({[id]:{x:100,y:-20}}),true);
 assert.equal(validarNodos({[id]:{x:Infinity,y:0}}),false);
 assert.equal(validarNodos({[id]:{x:20001,y:0}}),false);
 assert.equal(validarNodos({'otro:123':{x:0,y:0}}),false);
});
test('Mapa: consultas de proyecto, fotografía y preferencias incluyen alcance organizacional',async()=>{
 const llamadas:{sql:string;args:unknown[]}[]=[];
 const db={query:async(sql:string,args:unknown[])=>{llamadas.push({sql,args});return {rows:[],rowCount:0};}} as unknown as Pick<Pool,'query'>;
 await consultarProyecto(db,'p','org-a');
 await consultarFoto(db,'e','p','org-a');
 await leerPreferencias(db,'u','org-a','p');
 await guardarPreferencias(db,'u','org-a','p','nodos',{});
 assert.deepEqual(llamadas.map(l=>l.args),[['p','org-a'],['e','p','org-a'],['u','org-a','p'],['u','org-a','p','nodos','{}']]);
 assert.match(llamadas[0].sql,/c.organizacion_id = \$2/);
 assert.match(llamadas[1].sql,/c.organizacion_id=\$3/);
 assert.match(llamadas[2].sql,/usuario_id=\$1 AND organizacion_id=\$2 AND proyecto_id=\$3/);
 assert.match(llamadas[3].sql,/u.id=\$1 AND u.organizacion_id=\$2 AND u.activo/);
});
test('Mapa: preferencias parciales no reemplazan toda la configuración',async()=>{
 let sql='';
 const db={query:async(q:string)=>{sql=q;return {rows:[],rowCount:1};}} as unknown as Pick<Pool,'query'>;
 await guardarPreferencias(db,'u','org-a','p','nodos',{});
 assert.match(sql,/jsonb_set/);
 assert.match(sql,/ARRAY\[\$4::text\]/);
});
test('Mapa: rutas y controladores no contienen SQL ni almacenamiento R2 directo',()=>{
 for(const archivo of ['mapa-impacto.routes.ts','mapa-impacto.controller.ts']){
 const s=readFileSync(new URL('../src/modules/mapa-impacto/'+archivo,import.meta.url),'utf8');
 assert.doesNotMatch(s,/databasePool|\.query\(|firmarObjetoR2/);
 }
});
