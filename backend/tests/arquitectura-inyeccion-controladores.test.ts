import {crearControladoresFamilias} from '../src/modules/familias/familias.controller.js';
import {crearControladoresAsignacionesFamilia} from '../src/modules/familias/asignaciones-familias.controller.js';
import {crearControladoresPerfilesFamilia} from '../src/modules/familias/perfiles-familia.controller.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import type {Request,Response,RequestHandler} from 'express';
import {crearControladoresPortalDonantes} from '../src/modules/donantes/portal-donantes.controller.js';
import {crearControladoresAccesosDonantes} from '../src/modules/donantes/accesos-donantes.controller.js';
import {crearControladoresAuditoria} from '../src/modules/auditoria/auditoria.controller.js';

async function ejecutar(handler:RequestHandler, entrada:object){
 const salida:{status:number;body?:unknown;headers:Record<string,string>}={status:200,headers:{}};
 const res={
  status(n:number){salida.status=n;return this;},
  json(body:unknown){salida.body=body;return this;},
  send(body:unknown){salida.body=body;return this;},
  sendStatus(n:number){salida.status=n;return this;},
  set(k:string,v:string){salida.headers[k]=v;return this;},
  setHeader(k:string,v:string){salida.headers[k]=v;return this;},
 };
 await handler(entrada as Request,res as unknown as Response,()=>{});
 return salida;
}
const org='8a4f0915-257c-4c72-9816-ccde47da7598';
const actor='4da4077a-e048-4b87-9722-7644b11bb55e';
const proyecto='20338ba4-5fc4-4d23-bd48-0b3d73778005';

test('Inyección Donantes: portal obtiene identidad y tenant de sesión, no del cuerpo',async()=>{
 const llamadas:unknown[]=[];
 const ctrl=crearControladoresPortalDonantes({
  listarProyectosPortal:async ctx=>{llamadas.push(ctx);return [];},
  obtenerMapaPortal:async()=>null,
  obtenerImpactoFamiliarPortal:async()=>[],
 });
 const r=await ejecutar(ctrl.listarProyectosAutorizadosDonante,{auth:{sub:actor,organizacionId:org,permisos:['evidencias.ver']},body:{organizacionId:'otro'}});
 assert.deepEqual(llamadas,[{usuarioId:actor,organizacionId:org,puedeVerEvidencias:true}]);
 assert.equal(r.status,200);
 assert.deepEqual(r.body,{proyectos:[]});
 assert.equal((await ejecutar(ctrl.listarProyectosAutorizadosDonante,{})).status,401);
 const mapa=await ejecutar(ctrl.obtenerMapaAutorizadoDonante,{params:{proyectoId:proyecto},auth:{sub:actor,organizacionId:org,permisos:[]}});
 assert.equal(mapa.status,404);
});

test('Inyección Donantes: cuenta normaliza correo, conserva actor y tenant, y evita cache',async()=>{
 const llamadas:unknown[]=[];
 const ctrl=crearControladoresAccesosDonantes({
  crearCuentaDonante:async(...args)=>{llamadas.push(args);return {donante:{id:actor},contrasenaTemporal:'solo-prueba'};},
  guardarAsignacionProyecto:async()=>true,
  publicarEvidenciaDonante:async()=>true,
  listarFichasDonantes:async()=>[],
 });
 const auth={sub:actor,organizacionId:org};
 assert.equal((await ejecutar(ctrl.crearCuentaAccesoDonante,{auth,body:{email:'no-valido'}})).status,400);
 assert.equal(llamadas.length,0);
 const r=await ejecutar(ctrl.crearCuentaAccesoDonante,{auth,body:{email:' DONANTE@EXAMPLE.COM ',organizacionId:'otro'}});
 assert.equal(r.status,201);
 assert.equal(r.headers['Cache-Control'],'no-store');
 assert.deepEqual(llamadas,[['donante@example.com',actor,org]]);
 assert.equal((await ejecutar(crearControladoresAccesosDonantes(null).crearCuentaAccesoDonante,{auth,body:{email:'a@example.com'}})).status,503);
});

test('Inyección Auditoría: controlador delega tenant y filtros sin conexión real',async()=>{
 const llamadas:unknown[]=[];
 const ctrl=crearControladoresAuditoria({
  resumen:async(...args)=>{llamadas.push(args);return {total:1};},
  eventos:async()=>[],
  exportar:async()=>'fecha,accion',
 });
 const r=await ejecutar(ctrl.listarResumen,{auth:{organizacionId:org},query:{accion:'CREAR'}});
 assert.deepEqual(llamadas,[[org,{accion:'CREAR'}]]);
 assert.deepEqual(r.body,{total:1});
 assert.equal(r.headers['Cache-Control'],'no-store');
 const csv=await ejecutar(ctrl.exportarEventos,{auth:{organizacionId:org},query:{}});
 assert.equal(csv.headers['Content-Type'],'text/csv; charset=utf-8');
 assert.equal(csv.body,'fecha,accion');
 assert.equal((await ejecutar(crearControladoresAuditoria(null).listarResumen,{})).status,503);
});

test('Arquitectura: controladores intervenidos no importan configuración PostgreSQL',()=>{
 for(const nombre of ['auditoria/auditoria','donantes/accesos-donantes','donantes/administracion-donantes','donantes/brigadas','donantes/portal-donantes','familias/asignaciones-familias','familias/familias','familias/perfiles-familia']){
  const codigo=readFileSync(new URL('../src/modules/'+nombre+'.controller.ts',import.meta.url),'utf8');
  assert.doesNotMatch(codigo,/config\/database|databasePool/,nombre);
 }
});

test('Inyección Familias: consulta respeta tenant de sesión y protege caché',async()=>{
 const llamadas:unknown[]=[];
 const ctrl=crearControladoresFamilias({
  listarComunidadesFamilia:async()=>[],
  listarFamilias:async(...args)=>{llamadas.push(args);return [];},
  obtenerFamilia:async()=>null,
  crearFamilia:async()=>null,
  actualizarFamilia:async()=>false,
 });
 const r=await ejecutar(ctrl.listarExpedientesFamiliares,{auth:{organizacionId:org},body:{organizacionId:'otro'}});
 assert.equal(r.status,200);
 assert.deepEqual(r.body,{familias:[]});
 assert.deepEqual(llamadas,[[org]]);
 assert.equal(r.headers['Cache-Control'],'no-store');
 assert.equal((await ejecutar(crearControladoresFamilias(null).listarExpedientesFamiliares,{})).status,503);
});

test('Inyección Familias: asignación de brigada conserva actor, tenant y conflicto',async()=>{
 const llamadas:unknown[]=[];
 const ctrl=crearControladoresAsignacionesFamilia({
  listarBrigadasElegibles:async()=>[],
  asignarBrigadaFamiliar:async(...args)=>{llamadas.push(args);return {estado:'BRIGADA_NO_ELEGIBLE'};},
 });
 const r=await ejecutar(ctrl.actualizarBrigadaFamiliar,{params:{familiaId:actor,perfilId:proyecto},body:{brigadaId:null},auth:{sub:actor,organizacionId:org}});
 assert.equal(r.status,409);
 assert.deepEqual(llamadas,[[actor,proyecto,null,actor,org]]);
});

test('Inyección Familias: revisión no permite selección sin validación documental',async()=>{
 let escrituras=0;
 const ctrl=crearControladoresPerfilesFamilia({
  consultarProyectosDePerfiles:async()=>({rows:[]}),
  consultarPerfilesFamiliares:async()=>({rows:[]}),
  persistirEvaluacionFamiliar:async()=>({rows:[]}),
  persistirRevisionFamiliar:async()=>{escrituras++;return {rows:[]};},
 });
 const r=await ejecutar(ctrl.revisarEvaluacionFamiliar,{params:{familiaId:actor,perfilId:proyecto},body:{estado:'SELECCIONADO'},auth:{sub:actor,organizacionId:org}});
 assert.equal(r.status,409);
 assert.equal(escrituras,0);
});
