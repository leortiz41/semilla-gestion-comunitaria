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

test('Mapa: servicio independiente de PostgreSQL y R2; no firma evidencias de otro tenant',async()=>{
 const {crearServicioMapaImpacto}=await import('../src/modules/mapa-impacto/mapa-impacto.service.js');
 const {crearPersistenciaMapaImpacto}=await import('../src/modules/mapa-impacto/mapa-impacto.composition.js');
 const llamadas:string[]=[];
 const db={query:async(sql:string,args:unknown[])=>{
  llamadas.push(sql);
  if(sql.includes('FROM proyectos p JOIN comunidades c')&&sql.includes('p.id = $1'))return {rows:args[1]==='org'?[{id:'p'}]:[],rowCount:args[1]==='org'?1:0};
  if(sql.includes('FROM evidencias e')&&sql.includes('e.id=$1'))return {rows:args[2]==='org'?[{archivoUrl:'r2:clave'}]:[]};
  if(sql.includes('FROM evidencias e'))return {rows:[{id:'e',avanceId:'a',titulo:'Foto',descripcion:null,tipoMime:'image/png',archivoUrl:'r2:clave'}]};
  return {rows:[],rowCount:0};
 }} as unknown as Pick<Pool,'query'>;
 const firmas:unknown[][]=[];
 const servicio=crearServicioMapaImpacto({persistencia:crearPersistenciaMapaImpacto(db),almacenamiento:{disponible:()=>true,firmarLectura:async(clave,segundos)=>{firmas.push([clave,segundos]);return 'https://example.test/foto';}}});
 assert.equal(await servicio.obtenerMapa('p','ajena'),null);
 assert.equal(llamadas.length,1);
 assert.deepEqual(await servicio.obtenerEnlace('p','e','ajena'),{estado:'no_encontrada'});
 assert.equal(firmas.length,0);
 const mapa=await servicio.obtenerMapa('p','org');
 assert.equal(mapa?.evidencias[0].url,'https://example.test/foto');
 assert.deepEqual(await servicio.obtenerEnlace('p','e','org'),{estado:'ok',url:'https://example.test/foto'});
 assert.deepEqual(firmas,[['clave',3600],['clave',3600]]);
 const fuente=readFileSync(new URL('../src/modules/mapa-impacto/mapa-impacto.service.ts',import.meta.url),'utf8');
 assert.doesNotMatch(fuente,/databasePool|config\/database|\.repository\.js|\.query\(|firmarObjetoR2|r2-evidencias/);
});
test('Mapa: preferencias conservan alcance de usuario, organización y proyecto',async()=>{
 const {crearServicioMapaImpacto}=await import('../src/modules/mapa-impacto/mapa-impacto.service.js');
 const {crearPersistenciaMapaImpacto}=await import('../src/modules/mapa-impacto/mapa-impacto.composition.js');
 const llamadas:unknown[][]=[];
 const db={query:async(sql:string,args:unknown[])=>{
  llamadas.push(args);
  if(sql.includes('SELECT 1 FROM proyectos'))return {rows:[],rowCount:args[1]==='org'?1:0};
  return {rows:[{configuracion:{nodos:{}}}],rowCount:1};
 }} as unknown as Pick<Pool,'query'>;
 const servicio=crearServicioMapaImpacto({persistencia:crearPersistenciaMapaImpacto(db),almacenamiento:{disponible:()=>false,firmarLectura:async()=>{throw Error('no debe firmar');}}});
 assert.equal(await servicio.leerPreferencias('u','ajena','p'),null);
 assert.equal(await servicio.guardarPreferencias('u','ajena','p','nodos',{}),'no_encontrado');
 assert.deepEqual(await servicio.leerPreferencias('u','org','p'),{configuracion:{nodos:{}}});
 assert.equal(await servicio.guardarPreferencias('u','org','p','nodos',{}),'ok');
 assert.deepEqual(llamadas,[['p','ajena'],['p','ajena'],['p','org'],['u','org','p'],['p','org'],['u','org','p','nodos','{}']]);
});
