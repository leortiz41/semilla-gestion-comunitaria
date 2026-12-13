import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import type {Pool} from 'pg';
import {validarConfiguracion,respuesta} from '../src/modules/configuracion/configuracion.domain.js';
import {consultarConfiguracion,guardarConfiguracion,auditarConfiguracion} from '../src/modules/configuracion/configuracion.repository.js';
const datos={nombrePublico:'Organización de prueba',lema:'Desarrollo',bienvenidaTitulo:'Bienvenido',bienvenidaTexto:'Texto institucional',colorPrimario:'#28734c',colorSecundario:'#D98B36',colorFondo:'#F5F8F2',pdfPapel:'A4',pdfOrientacion:'portrait',pdfMargenMm:18,pdfMostrarLogo:true,pdfMostrarLema:false,logo:null};
test('Configuración: valida colores, documentos y logo',()=>{
 assert.equal(validarConfiguracion(datos).ok,true);
 for(const cambio of [{colorPrimario:'red'},{nombrePublico:' '},{bienvenidaTitulo:'<script>'},{pdfMargenMm:36},{pdfPapel:'INVALIDO'},{pdfMostrarLogo:'true'},{logo:'data:image/svg+xml;base64,AAAA'}])assert.equal(validarConfiguracion({...datos,...cambio}).ok,false);
 const png=Buffer.alloc(24);Buffer.from([137,80,78,71,13,10,26,10]).copy(png);
 assert.equal(validarConfiguracion({...datos,logo:'data:image/png;base64,'+png.toString('base64')}).ok,true);
 assert.equal(respuesta({nombreOrganizacion:'Prueba'}).nombrePublico,'Prueba');
 assert.equal(respuesta({pdfMostrarLogo:false}).pdfMostrarLogo,false);
});
test('Configuración: persistencia y auditoría conservan organización y usuario',async()=>{
 const llamadas:{sql:string;args:unknown[]}[]=[];
 const db={query:async(sql:string,args:unknown[])=>{llamadas.push({sql,args});return {rows:[]};}} as unknown as Pick<Pool,'query'>;
 await consultarConfiguracion(db,'org');
 await guardarConfiguracion(db,'org','u',datos,null,null);
 await auditarConfiguracion(db,'u','org',{},datos);
 assert.deepEqual(llamadas[0].args,['org']);
 assert.match(llamadas[0].sql,/WHERE o.id=\$1 AND o.activo/);
 assert.match(llamadas[1].sql,/ON CONFLICT\(organizacion_id\)/);
 assert.equal(llamadas[1].args[0],'org');
 assert.equal(llamadas[1].args[5],'#28734C');
 assert.equal(llamadas[1].args[15],'u');
 assert.match(llamadas[2].sql,/CONFIGURAR_IDENTIDAD_INSTITUCIONAL/);
 assert.deepEqual(llamadas[2].args.slice(0,2),['u','org']);
});
test('Configuración: rutas y controladores no contienen SQL y conservan permisos',()=>{
 const leer=(n:string)=>readFileSync(new URL('../src/modules/configuracion/'+n,import.meta.url),'utf8');
 const rutas=leer('configuracion.routes.ts'),controlador=leer('configuracion.controller.ts'),servicio=leer('configuracion.service.ts');
 assert.doesNotMatch(rutas+controlador,/databasePool|\.query\(/);
 assert.match(rutas,/use\(authenticateAccessToken\)/);
 assert.match(rutas,/requireRole\('ADMINISTRADOR'\)/);
 assert.match(rutas,/requirePermission\('usuarios.gestionar'\)/);
 assert.match(rutas,/put\('\/',\.\.\.administrar,actualizar\)/);
 assert.match(servicio,/repo.consultarConfiguracion\(org\)/);
 assert.doesNotMatch(servicio,/databasePool|config\/database|\.repository\.js|\.query\(/);
 assert.match(leer('configuracion.composition.ts'),/cliente.query\('ROLLBACK'\)/);
});

test('Configuración: servicio mantiene tenant y usuario mediante dependencias inyectadas',async()=>{
 const {crearServicioConfiguracion}=await import('../src/modules/configuracion/configuracion.service.js');
 const llamadas:unknown[][]=[];
 const repo={
  consultarConfiguracion:async(org:string)=>{llamadas.push(['consultar',org]);return {rows:[{organizacionId:org,nombrePublico:datos.nombrePublico}]};},
  guardarConfiguracion:async(...args:unknown[])=>{llamadas.push(['guardar',...args]);return {rows:[{}]};},
  auditarConfiguracion:async(...args:unknown[])=>{llamadas.push(['auditar',...args]);},
 };
 const servicio=crearServicioConfiguracion({persistencia:repo,transaccion:async fn=>fn(repo)});
 const resultado=await servicio.actualizar('org','actor',datos,null,null);
 assert.equal(resultado.organizacionId,'org');
 assert.equal(resultado.nombrePublico,datos.nombrePublico);
 assert.deepEqual(llamadas[0],['consultar','org']);
 assert.deepEqual(llamadas[1].slice(0,3),['guardar','org','actor']);
 assert.deepEqual(llamadas[2].slice(0,3),['auditar','actor','org']);
 assert.deepEqual(llamadas[3],['consultar','org']);
});
test('Configuración: actualización y auditoría son atómicas y liberan conexión',async()=>{
 const {crearDependenciasConfiguracion}=await import('../src/modules/configuracion/configuracion.composition.js');
 const {crearServicioConfiguracion}=await import('../src/modules/configuracion/configuracion.service.js');
 const llamadas:string[]=[];
 let fallar=false;
 const cliente={query:async(sql:string)=>{llamadas.push(sql.trim().split(/\s+/)[0]);
  if(fallar&&sql.includes('INSERT INTO bitacora_auditoria'))throw Error('auditoria');
  return {rows:[{organizacionId:'org',nombrePublico:datos.nombrePublico}]};
 },release:()=>llamadas.push('RELEASE')};
 const servicio=crearServicioConfiguracion(crearDependenciasConfiguracion({connect:async()=>cliente} as unknown as Pool));
 await servicio.actualizar('org','actor',datos,null,null);
 assert.deepEqual(llamadas,['BEGIN','SELECT','INSERT','INSERT','SELECT','COMMIT','RELEASE']);
 llamadas.length=0;fallar=true;
 await assert.rejects(servicio.actualizar('org','actor',datos,null,null),/auditoria/);
 assert.deepEqual(llamadas,['BEGIN','SELECT','INSERT','INSERT','ROLLBACK','RELEASE']);
});
