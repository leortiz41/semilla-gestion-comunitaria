import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import type {Pool} from 'pg';
import {fotoValida,datosPerfilValidos} from '../src/modules/perfil/perfil.domain.js';
import {consultarPerfil,bloquearCuenta,guardarPerfil,auditarPerfil} from '../src/modules/perfil/perfil.repository.js';
test('Perfil: valida nombre y formatos de fotografía permitidos',()=>{
 assert.equal(datosPerfilValidos('Nombre visible',null),true);
 assert.equal(datosPerfilValidos('<script>',null),false);
 assert.equal(datosPerfilValidos('a'.repeat(141),null),false);
 assert.equal(datosPerfilValidos('Nombre',undefined),false);
 const png=Buffer.alloc(24);Buffer.from([137,80,78,71,13,10,26,10]).copy(png);
 const datos=png.toString('base64');
 assert.deepEqual(fotoValida('data:image/png;base64,'+datos),{tipo:'image/png',datos});
 assert.equal(fotoValida('data:image/jpeg;base64,'+datos),null);
 assert.equal(fotoValida('data:image/svg+xml;base64,'+datos),null);
 assert.equal(fotoValida('data:image/png;base64,'+Buffer.alloc(200001).toString('base64')),null);
});
test('Perfil: consulta y escritura conservan identidad y organización',async()=>{
 const llamadas:{sql:string;args:unknown[]}[]=[];
 const db={query:async(sql:string,args:unknown[])=>{llamadas.push({sql,args});return {rows:[]};}} as unknown as Pick<Pool,'query'>;
 await consultarPerfil(db,'u','org');
 await bloquearCuenta(db,'u','org');
 await guardarPerfil(db,'u','org',' Nombre ',null);
 await auditarPerfil(db,'u');
 assert.deepEqual(llamadas[0].args,['u','org']);
 assert.match(llamadas[0].sql,/u.id=\$1 AND u.organizacion_id=\$2 AND u.activo/);
 assert.match(llamadas[1].sql,/organizacion_id=\$2 AND activo FOR UPDATE/);
 assert.deepEqual(llamadas[2].args,['u','org','Nombre',null,null]);
 assert.match(llamadas[3].sql,/ACTUALIZAR_PERFIL_PROPIO/);
});
test('Perfil: rutas autenticadas y controlador sin SQL directo',()=>{
 const leer=(n:string)=>readFileSync(new URL('../src/modules/perfil/'+n,import.meta.url),'utf8');
 const rutas=leer('perfil.routes.ts'),controlador=leer('perfil.controller.ts'),servicio=leer('perfil.service.ts');
 assert.match(rutas,/perfilRouter.use\(authenticateAccessToken\)/);
 assert.doesNotMatch(rutas+controlador,/databasePool|\.query\(/);
 assert.match(controlador,/private, no-store/);
 assert.doesNotMatch(servicio,/databasePool|config\/database|\.repository\.js|\.query\(/);
 assert.match(leer('perfil.composition.ts'),/cliente.query\('ROLLBACK'\)/);
});

test('Perfil: servicio conserva identidad y fotografía mediante dependencias inyectadas',async()=>{
 const {crearServicioPerfil}=await import('../src/modules/perfil/perfil.service.js');
 const llamadas:unknown[][]=[];
 const archivo={tipo:'image/png',datos:'prueba'} as const;
 const repo={
  consultarPerfil:async(usuario:string,org:string)=>{llamadas.push(['consultar',usuario,org]);return {rows:[{nombreVisible:null,nombreRegistro:'Nombre',fotoBase64:archivo.datos,fotoTipo:archivo.tipo,email:'prueba@example.test',organizacion:'Prueba',ultimoAcceso:null}]};},
  bloquearCuenta:async(usuario:string,org:string)=>{llamadas.push(['bloquear',usuario,org]);return {rows:[{}]};},
  guardarPerfil:async(...args:unknown[])=>{llamadas.push(['guardar',...args]);},
  auditarPerfil:async(usuario:string)=>{llamadas.push(['auditar',usuario]);},
 };
 const servicio=crearServicioPerfil({persistencia:repo,transaccion:async fn=>fn(repo)});
 const perfil=await servicio.consultarPerfil('u','org');
 assert.equal(perfil.nombreVisible,'Nombre');
 assert.equal(perfil.foto,'data:image/png;base64,prueba');
 assert.deepEqual(await servicio.actualizarPerfil('u','org',' Nombre ',archivo),{nombreVisible:'Nombre',foto:'data:image/png;base64,prueba'});
 assert.deepEqual(llamadas,[['consultar','u','org'],['bloquear','u','org'],['guardar','u','org',' Nombre ',archivo],['auditar','u']]);
});
test('Perfil: escritura y auditoría comparten transacción y revierten ante fallo',async()=>{
 const {crearDependenciasPerfil}=await import('../src/modules/perfil/perfil.composition.js');
 const {crearServicioPerfil,ErrorPerfil}=await import('../src/modules/perfil/perfil.service.js');
 const llamadas:string[]=[];
 let modo='ok';
 const cliente={query:async(sql:string)=>{
  llamadas.push(sql.trim().split(/\s+/)[0]);
  if(modo==='error'&&sql.includes('INSERT INTO bitacora_auditoria'))throw Error('auditoria');
  return {rows:modo==='ausente'?[]:[{id:'u'}]};
 },release:()=>llamadas.push('RELEASE')};
 const servicio=crearServicioPerfil(crearDependenciasPerfil({connect:async()=>cliente} as unknown as Pool));
 await servicio.actualizarPerfil('u','org','Nombre',null);
 assert.deepEqual(llamadas,['BEGIN','SELECT','INSERT','INSERT','COMMIT','RELEASE']);
 llamadas.length=0;modo='error';
 await assert.rejects(servicio.actualizarPerfil('u','org','Nombre',null),/auditoria/);
 assert.deepEqual(llamadas,['BEGIN','SELECT','INSERT','INSERT','ROLLBACK','RELEASE']);
 llamadas.length=0;modo='ausente';
 await assert.rejects(servicio.actualizarPerfil('u','org','Nombre',null),(error:unknown)=>error instanceof ErrorPerfil&&error.status===404);
 assert.deepEqual(llamadas,['BEGIN','SELECT','ROLLBACK','RELEASE']);
});
