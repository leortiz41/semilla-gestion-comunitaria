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

test('Documentos: servicio aislado y descarga privada solo después de consultar el tenant',async()=>{
 const {crearServicioDocumentosFamilia}=await import('../src/modules/familias/documentos-familia.service.js');
 const llamadas:unknown[][]=[];
 const servicio=crearServicioDocumentosFamilia({
  baseDisponible:()=>true,almacenamientoDisponible:()=>true,
  retirarConAuditoria:async()=>null,familiaDisponible:async()=>true,cargarObjeto:async()=>{},eliminarObjeto:async()=>{},registrarConAuditoria:async()=>true,
  consultarDocumentos:async()=>({rows:[]}),
  consultarDocumento:async(f,o,d)=>{llamadas.push([f,o,d]);return {rows:o==='org'?[{clave:'privada'}]:[]};},
  firmarDescarga:async(c,s)=>{llamadas.push([c,s]);return 'url-firmada';},
  revisarConAuditoria:async()=>null,
 });
 assert.equal(await servicio.prepararDescarga('f','ajena','d'),null);
 assert.deepEqual(await servicio.prepararDescarga('f','org','d'),{url:'url-firmada',venceEnSegundos:120});
 assert.deepEqual(llamadas,[['f','ajena','d'],['f','org','d'],['privada',120]]);
 const codigo=readFileSync(new URL('../src/modules/familias/documentos-familia.service.ts',import.meta.url),'utf8');
 assert.doesNotMatch(codigo,/databasePool|config\/database|r2-evidencias|\.repository\.js|\.query\(/);
});
test('Documentos: revisión y auditoría son atómicas, incluso cuando falla la auditoría',async()=>{
 const {crearDependenciasDocumentosFamilia}=await import('../src/modules/familias/documentos-familia.composition.js');
 const llamadas:string[]=[];
 let modo='ok';
 const cliente={query:async(sql:string)=>{const op=sql.trim().split(/\s+/)[0];llamadas.push(op);
  if(op==='UPDATE')return {rows:modo==='ausente'?[]:[{id:'d',estado:'APROBADO'}]};
  if(op==='INSERT'&&modo==='error')throw Error('auditoria');
  return {rows:[]};},release:()=>llamadas.push('RELEASE')};
 const deps=crearDependenciasDocumentosFamilia({connect:async()=>cliente} as unknown as Pool);
 const revisar=()=>deps.revisarConAuditoria('f','org','d','APROBADO','','u');
 assert.deepEqual(await revisar(),{id:'d',estado:'APROBADO'});
 assert.deepEqual(llamadas,['BEGIN','UPDATE','INSERT','COMMIT','RELEASE']);
 llamadas.length=0;modo='ausente';assert.equal(await revisar(),null);
 assert.deepEqual(llamadas,['BEGIN','UPDATE','ROLLBACK','RELEASE']);
 llamadas.length=0;modo='error';await assert.rejects(revisar(),/auditoria/);
 assert.deepEqual(llamadas,['BEGIN','UPDATE','INSERT','ROLLBACK','RELEASE']);
});
