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

test('Contratos: servicio no depende de infraestructura y conserva el control de versiones',async()=>{
 const {crearServicioContratos,ErrorContrato}=await import('../src/modules/contratos/contratos.service.js');
 const fuente=readFileSync(new URL('../src/modules/contratos/contratos.service.ts',import.meta.url),'utf8');
 assert.doesNotMatch(fuente,/databasePool|config\/database|\.repository\.js|\.query\(/);
 const {crearDependenciasContratos}=await import('../src/modules/contratos/contratos.composition.js');
 const llamadas:{sql:string;args?:unknown[]}[]=[];
 const cliente={query:async(sql:string,args?:unknown[])=>{llamadas.push({sql,args});return {rows:[],rowCount:0};},release:()=>llamadas.push({sql:'RELEASE'})};
 const servicio=crearServicioContratos(crearDependenciasContratos({connect:async()=>cliente} as unknown as Pool));
 await assert.rejects(servicio.editarDocumento('d','org','u',3,'Contrato',doc),(error:unknown)=>error instanceof ErrorContrato&&error.status===409);
 assert.deepEqual(llamadas[1].args?.slice(0,3),['d','org',3]);
 assert.deepEqual(llamadas.map(x=>x.sql.trim().split(/\s+/)[0]),['BEGIN','UPDATE','ROLLBACK','RELEASE']);
});
test('Contratos: borrador, versión y auditoría se confirman juntos o revierten',async()=>{
 const {crearServicioContratos}=await import('../src/modules/contratos/contratos.service.js');
 const {crearDependenciasContratos}=await import('../src/modules/contratos/contratos.composition.js');
 const llamadas:{sql:string;args?:unknown[]}[]=[];
 let fallar=false;
 const cliente={query:async(sql:string,args?:unknown[])=>{
  llamadas.push({sql,args});
  if(fallar&&sql.includes('INSERT INTO bitacora_auditoria'))throw Error('auditoria');
  return {rows:[{id:'d',version:1}],rowCount:1};
 },release:()=>llamadas.push({sql:'RELEASE'})};
 const servicio=crearServicioContratos(crearDependenciasContratos({connect:async()=>cliente} as unknown as Pool));
 const datos={titulo:'Contrato',contenido:doc,proyectoId:'p',proveedorId:'v'};
 assert.deepEqual(await servicio.crearDocumento('org','u',datos),{id:'d',version:1});
 assert.deepEqual(llamadas[1].args,['p','org']);
 assert.deepEqual(llamadas[2].args,['v','org']);
 assert.match(llamadas[4].sql,/INSERT INTO contratos_documento_versiones/);
 assert.match(llamadas[5].sql,/INSERT INTO bitacora_auditoria/);
 assert.deepEqual(llamadas.slice(-2).map(x=>x.sql),['COMMIT','RELEASE']);
 llamadas.length=0;fallar=true;
 await assert.rejects(servicio.crearDocumento('org','u',datos),/auditoria/);
 assert.deepEqual(llamadas.slice(-2).map(x=>x.sql),['ROLLBACK','RELEASE']);
 assert.ok(!llamadas.some(x=>x.sql==='COMMIT'));
});
