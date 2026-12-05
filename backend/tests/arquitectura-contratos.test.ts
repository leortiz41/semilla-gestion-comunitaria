import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import type {Pool} from 'pg';
import {documentoValido,tituloValido} from '../src/modules/contratos/contratos.domain.js';
import {editarPlantilla,editarDocumento,proveedor,trabajador,plantilla,proyecto} from '../src/modules/contratos/contratos.repository.js';

const doc={type:'doc',content:[{type:'paragraph',content:[{type:'text',text:'Contrato de prueba'}]}]};
test('Contratos: valida documento estructurado y rechaza nodos y atributos no autorizados',()=>{
 assert.equal(documentoValido(doc),true);
 assert.equal(documentoValido({type:'doc',content:[{type:'script',text:'x'}]}),false);
 assert.equal(documentoValido({type:'doc',content:[{type:'heading',attrs:{level:9}}]}),false);
 assert.equal(documentoValido({type:'doc',content:[{type:'paragraph',content:[{type:'text',text:'x',marks:[{type:'link',attrs:{href:'https://example.com'}}]}]}]}),false);
 assert.equal(tituloValido('  '),false);
 assert.equal(tituloValido('Contrato válido'),true);
});
test('Contratos: alcance organizacional y control optimista de versiones',async()=>{
 const llamadas:{sql:string;args:unknown[]}[]=[];
 const db={query:async(sql:string,args:unknown[])=>{llamadas.push({sql,args});return {rows:[],rowCount:0};}} as unknown as Pick<Pool,'query'>;
 await proyecto(db,'p','org');
 await proveedor(db,'v','org');
 await trabajador(db,'t','p','org');
 await plantilla(db,'pl','org');
 await editarPlantilla(db,'pl','org',2,doc);
 await editarDocumento(db,'d','org',3,'Contrato',doc,'u');
 assert.deepEqual(llamadas.slice(0,4).map(x=>x.args),[['p','org'],['v','org'],['t','p','org'],['pl','org']]);
 assert.match(llamadas[0].sql,/c.organizacion_id=\$2/);
 assert.match(llamadas[1].sql,/organizacion_id=\$2 AND activo/);
 assert.match(llamadas[2].sql,/c.organizacion_id=\$3/);
 assert.match(llamadas[3].sql,/organizacion_id=\$2 AND activo/);
 assert.match(llamadas[4].sql,/organizacion_id=\$2 AND version=\$3 AND activo/);
 assert.match(llamadas[5].sql,/organizacion_id=\$2 AND version=\$3 AND estado='BORRADOR'/);
});
test('Contratos: rutas y controladores delegan persistencia y conservan permisos',()=>{
 const ruta=readFileSync(new URL('../src/modules/contratos/contratos.routes.ts',import.meta.url),'utf8');
 const controlador=readFileSync(new URL('../src/modules/contratos/contratos.controller.ts',import.meta.url),'utf8');
 assert.doesNotMatch(ruta+controlador,/databasePool|\.query\(/);
 assert.match(ruta,/requireRole\('ADMINISTRADOR', 'COORDINADOR', 'CAMPO'\)/);
 assert.match(ruta,/requirePermission\('pagos.ver'\)/);
 assert.match(ruta,/requirePermission\('pagos.gestionar'\)/);
 for(const endpoint of ["post('/plantillas',...escribir","put('/plantillas/:id',...escribir","post('/documentos',...escribir","put('/documentos/:id',...escribir"])assert.ok(ruta.includes(endpoint));
});
