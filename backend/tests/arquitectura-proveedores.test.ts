import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import type {Pool} from 'pg';
import {validarProveedor,datosValidos,tipoBaseDuplicado} from '../src/modules/proveedores/proveedores.domain.js';
import {tipoExiste,listarTipos,insertarTipo,listarProveedores,insertarProveedor,actualizarProveedor} from '../src/modules/proveedores/proveedores.repository.js';

test('Proveedores: valida nombre, tipo, correo y longitudes',()=>{
 const valido={nombre:'Proveedor de prueba',tipo:'PROVEEDOR',email:'prueba@example.com'};
 assert.equal(datosValidos(validarProveedor(valido)),true);
 for(const invalido of [{nombre:' '},{tipo:''},{email:'incorrecto'},{telefono:'a'.repeat(61)},{categoria:123}])assert.equal(datosValidos(validarProveedor({...valido,...invalido})),false);
 assert.equal(tipoBaseDuplicado('proveedor'),true);
 assert.equal(tipoBaseDuplicado('Transporte comunitario'),false);
});
test('Proveedores: consultas parametrizadas por organización',async()=>{
 const llamadas:{sql:string;args:unknown[]}[]=[];
 const db={query:async(sql:string,args:unknown[])=>{llamadas.push({sql,args});return {rows:[],rowCount:0};}} as unknown as Pick<Pool,'query'>;
 const d=validarProveedor({nombre:'Prueba',tipo:'PROVEEDOR'});
 await tipoExiste(db,'TIPO_PRUEBA','org-a');
 await listarTipos(db,'org-a');
 await insertarTipo(db,'org-a','TIPO_PRUEBA','Prueba','');
 await listarProveedores(db,'org-a');
 await insertarProveedor(db,'org-a',d);
 await actualizarProveedor(db,'p','org-a',d,false);
 assert.deepEqual(llamadas[0].args,['TIPO_PRUEBA','org-a']);
 assert.match(llamadas[0].sql,/organizacion_id=\$2 AND activo/);
 assert.match(llamadas[1].sql,/organizacion_id=\$1 AND activo/);
 assert.equal(llamadas[2].args[0],'org-a');
 assert.match(llamadas[3].sql,/organizacion_id=\$1/);
 assert.equal(llamadas[4].args[0],'org-a');
 assert.deepEqual(llamadas[5].args.slice(0,2),['p','org-a']);
 assert.equal(llamadas[5].args[11],false);
 assert.match(llamadas[5].sql,/WHERE id=\$1 AND organizacion_id=\$2/);
});
test('Proveedores: rutas y controladores delegan SQL y mantienen permisos',()=>{
 const ruta=readFileSync(new URL('../src/modules/proveedores/proveedores.routes.ts',import.meta.url),'utf8');
 const controlador=readFileSync(new URL('../src/modules/proveedores/proveedores.controller.ts',import.meta.url),'utf8');
 assert.doesNotMatch(ruta+controlador,/databasePool|\.query\(/);
 assert.match(ruta,/requireRole\('ADMINISTRADOR','COORDINADOR','CAMPO'\)/);
 assert.match(ruta,/requirePermission\('pagos.ver'\)/);
 assert.match(ruta,/requireRole\('ADMINISTRADOR','COORDINADOR'\)/);
 assert.match(ruta,/requirePermission\('pagos.gestionar'\)/);
 assert.match(ruta,/proveedoresRouter\.post\('\/tipos',\.\.\.modificar,crearTipo\)/);
 assert.match(ruta,/proveedoresRouter\.post\('\/',\.\.\.modificar,crear\)/);
 assert.match(ruta,/proveedoresRouter\.put\('\/:id',\.\.\.modificar,editar\)/);
});

test('Proveedores: servicio conserva tipos base, disponibilidad y aislamiento mediante contrato',async()=>{
 const {crearServicioProveedores}=await import('../src/modules/proveedores/proveedores.service.js');
 const llamadas:unknown[][]=[];
 let disponible=true;
 const servicio=crearServicioProveedores({
  disponible:()=>disponible,
  tipoExiste:async(tipo,org)=>{llamadas.push([tipo,org]);return org==='org-a';},
  listarTipos:async(org)=>{llamadas.push([org]);return [{codigo:'TIPO_LOCAL',nombre:'Local',descripcion:null}];},
  insertarTipo:async(org,codigo,nombre,descripcion)=>{llamadas.push([org,codigo,nombre,descripcion]);return {codigo,nombre,descripcion};},
  listarProveedores:async(org)=>{llamadas.push([org]);return [];},
  insertarProveedor:async(org,d)=>{llamadas.push([org,d]);return 'p1';},
  actualizarProveedor:async(id,org,d,activo)=>{llamadas.push([id,org,d,activo]);return false;},
 });
 assert.equal(servicio.baseDisponible(),true);
 assert.equal(await servicio.tipoAutorizado('PROVEEDOR','org-a'),true);
 assert.equal(await servicio.tipoAutorizado('TIPO_LOCAL','org-a'),true);
 assert.equal(await servicio.tipoAutorizado('TIPO_LOCAL','org-b'),false);
 assert.equal((await servicio.listarTipos('org-a')).length,5);
 const tipo=await servicio.crearTipo('org-a','Local','Detalle');
 assert.match(tipo.codigo,/^TIPO_[A-F0-9]{20}$/);
 assert.deepEqual(await servicio.listar('org-a'),[]);
 const d=validarProveedor({nombre:'Prueba',tipo:'PROVEEDOR'});
 assert.equal(await servicio.crear('org-a',d),'p1');
 assert.equal(await servicio.editar('p1','org-b',d,false),false);
 disponible=false;
 assert.equal(servicio.baseDisponible(),false);
 assert.equal(await servicio.tipoAutorizado('TIPO_LOCAL','org-a'),false);
 assert.equal(await servicio.tipoAutorizado('PROVEEDOR','org-a'),true);
 assert.deepEqual(llamadas,[['TIPO_LOCAL','org-a'],['TIPO_LOCAL','org-b'],['org-a'],['org-a',tipo.codigo,'Local','Detalle'],['org-a'],['org-a',d],['p1','org-b',d,false]]);
});
test('Proveedores: servicio no depende de infraestructura PostgreSQL',()=>{
 const fuente=readFileSync(new URL('../src/modules/proveedores/proveedores.service.ts',import.meta.url),'utf8');
 assert.doesNotMatch(fuente,/databasePool|\.query\(|config\/database|from ['"]pg['"]/);
});
