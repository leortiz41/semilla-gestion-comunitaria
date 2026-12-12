import {crearControladoresCredencialesCuentas} from '../src/modules/usuarios/credenciales-cuentas.controller.js';
import {crearControladoresRoles} from '../src/modules/usuarios/roles.controller.js';
import {crearControladoresRetiroCuentas} from '../src/modules/usuarios/retiro-cuentas.controller.js';
import {crearControladoresEdicionCuentas} from '../src/modules/usuarios/edicion-cuentas.controller.js';
import {crearControladoresAvances} from '../src/modules/proyectos/avances-actividad.controller.js';
import {crearControladoresCierreProyecto} from '../src/modules/proyectos/cierre-proyecto.controller.js';
import {crearControladoresPlanificacionActividad} from '../src/modules/proyectos/planificacion-actividad.controller.js';
import {crearControladoresSolicitudes} from '../src/modules/pagos/solicitudes.controller.js';
import {crearControladoresDesembolsos} from '../src/modules/pagos/desembolsos.controller.js';
import {crearControladoresEvidenciasPago} from '../src/modules/pagos/evidencias-pago.controller.js';
import {ErrorSolicitudPago} from '../src/modules/pagos/solicitudes.service.js';
import {ErrorDesembolso} from '../src/modules/pagos/desembolsos.service.js';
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
 for(const nombre of ['auditoria/auditoria','donantes/accesos-donantes','donantes/administracion-donantes','donantes/brigadas','donantes/portal-donantes','familias/asignaciones-familias','familias/familias','familias/perfiles-familia','pagos/contrataciones','pagos/desembolsos','pagos/evidencias-pago','pagos/historial-pagos','pagos/pagos','pagos/solicitudes','proyectos/avances-actividad','proyectos/cierre-proyecto','proyectos/consultas-proyectos','proyectos/planificacion-actividad','usuarios/credenciales-cuentas','usuarios/cuentas','usuarios/edicion-cuentas','usuarios/retiro-cuentas','usuarios/roles','usuarios/usuarios']){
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

test('Inyección Pagos: solicitud rechaza importe inválido y delega identidad autenticada',async()=>{
 const llamadas:unknown[]=[];
 const ctrl=crearControladoresSolicitudes({
  crearSolicitudPago:async(...args)=>{llamadas.push(args);return {id:proyecto};},
  revisarSolicitudPago:async()=>({id:proyecto,estado:'APROBADA'}),
 });
 const auth={sub:actor,organizacionId:org,roles:['CAMPO']};
 const datos={proyectoId:proyecto,destinatarioTipo:'PROVEEDOR',destinatarioId:actor,concepto:'Materiales',monto:100};
 assert.equal((await ejecutar(ctrl.crearSolicitud,{auth,body:{...datos,monto:-1}})).status,400);
 assert.equal(llamadas.length,0);
 const r=await ejecutar(ctrl.crearSolicitud,{auth,body:datos});
 assert.equal(r.status,201);
 assert.deepEqual(llamadas,[[auth,datos]]);
});

test('Inyección Pagos: revisión conserva rechazo del caso de uso y valida motivo',async()=>{
 let llamadas=0;
 const ctrl=crearControladoresSolicitudes({
  crearSolicitudPago:async()=>({id:proyecto}),
  revisarSolicitudPago:async()=>{llamadas++;throw new ErrorSolicitudPago(409,'Presupuesto insuficiente');},
 });
 const auth={sub:actor,organizacionId:org,roles:['COORDINADOR']};
 assert.equal((await ejecutar(ctrl.revisarSolicitud,{auth,params:{id:proyecto},body:{estado:'RECHAZADA',motivo:''}})).status,400);
 assert.equal(llamadas,0);
 const r=await ejecutar(ctrl.revisarSolicitud,{auth,params:{id:proyecto},body:{estado:'APROBADA'}});
 assert.equal(r.status,409);
 assert.deepEqual(r.body,{message:'Presupuesto insuficiente'});
 assert.equal(llamadas,1);
});

test('Inyección Pagos: confirmación valida entrega y conserva conflicto por evidencia',async()=>{
 let llamadas=0;
 const ctrl=crearControladoresDesembolsos({
  registrarDesembolso:async()=>({id:proyecto,estado:'REGISTRADO'}),
  confirmarDesembolso:async()=>{llamadas++;throw new ErrorDesembolso(409,'Falta evidencia obligatoria');},
 });
 const auth={sub:actor,organizacionId:org,roles:['ADMINISTRADOR']};
 assert.equal((await ejecutar(ctrl.confirmarAbono,{auth,params:{id:proyecto},body:{}})).status,400);
 assert.equal(llamadas,0);
 const r=await ejecutar(ctrl.confirmarAbono,{auth,params:{id:proyecto},body:{fechaEntrega:'2020-01-01',receptor:'Receptor de prueba',observaciones:''}});
 assert.equal(r.status,409);
 assert.deepEqual(r.body,{message:'Falta evidencia obligatoria'});
 assert.equal(llamadas,1);
});

test('Inyección Pagos: evidencia privada conserva cabeceras de descarga y contexto',async()=>{
 const llamadas:unknown[]=[];
 const datos=Buffer.from('documento de prueba');
 const ctrl=crearControladoresEvidenciasPago({
  cargarEvidenciaPago:async()=>({id:actor,tipo:'RECIBO_FIRMADO',mime:'application/pdf',tamano:datos.length}),
  consultarEvidenciasPago:async()=>({evidencias:[]}),
  descargarEvidenciaPago:async(...args)=>{llamadas.push(args);return {mime:'application/pdf',datos};},
  eliminarEvidenciaPago:async()=>({id:actor,limpiezaPendiente:false}),
 });
 const auth={sub:actor,organizacionId:org,roles:['ADMINISTRADOR']};
 const r=await ejecutar(ctrl.descargarEvidencia,{auth,params:{id:proyecto,evidenciaId:actor}});
 assert.deepEqual(llamadas,[[auth,proyecto,actor]]);
 assert.equal(r.headers['Cache-Control'],'private, no-store');
 assert.equal(r.headers['X-Content-Type-Options'],'nosniff');
 assert.equal(r.headers['Content-Type'],'application/pdf');
 assert.deepEqual(r.body,datos);
});

test('Arquitectura Pagos: routers conservan separación de composición y persistencia',()=>{
 for(const nombre of ['pagos','pagos-operaciones']){
  const codigo=readFileSync(new URL('../src/modules/pagos/'+nombre+'.routes.ts',import.meta.url),'utf8');
  assert.doesNotMatch(codigo,/databasePool|config\/database|\.query\(/,nombre);
  assert.ok(codigo.includes('./pagos.composition.js'));
 }
});

test('Inyección Proyectos: revisión de avance conserva contexto y comunica exceso de meta',async()=>{
 const llamadas:unknown[]=[];
 const ctrl=crearControladoresAvances({
  registrarAvanceActividad:async()=>null,
  editarAvanceActividad:async()=>false,
  transicionarAvanceActividad:async(...args)=>{llamadas.push(args);return false;},
  comprobarTipoDeMetaAvance:async()=>'OK',
  consultarExcesoDeMeta:async(...args)=>{llamadas.push(args);return {total:12,meta:10,unidad:'viviendas'};},
 });
 const actividad='e1e9c020-a1a4-4f0d-9d03-616733af6751';
 const params={proyectoId:proyecto,actividadId:actividad,avanceId:actor};
 const auth={sub:actor,organizacionId:org,roles:['COORDINADOR']};
 const r=await ejecutar(ctrl.revisar('validar'),{params,auth,body:{}});
 assert.equal(r.status,409);
 assert.match((r.body as {message:string}).message,/supera la meta planificada/);
 assert.deepEqual(llamadas,[[proyecto,actividad,actor,org,actor,'VALIDAR',undefined,true],[actor,actividad,proyecto,org]]);
});

test('Inyección Proyectos: cierre exige autorización y conserva resultado incompleto',async()=>{
 const llamadas:unknown[]=[];
 const ctrl=crearControladoresCierreProyecto({
  consultarEstadoCierre:async()=>null,
  ejecutarFinalizacionProyecto:async(...args)=>{llamadas.push(args);return {tipo:'INCOMPLETO',revision:null};},
  ejecutarReaperturaProyecto:async()=>'OK',
 });
 const params={proyectoId:proyecto},body={evidenciasRevisadas:true,recursosRevisados:true};
 assert.equal((await ejecutar(ctrl.confirmarFinalizacionProyecto,{params,body,auth:{sub:actor,organizacionId:org,roles:['CAMPO']}})).status,403);
 assert.equal(llamadas.length,0);
 const r=await ejecutar(ctrl.confirmarFinalizacionProyecto,{params,body,auth:{sub:actor,organizacionId:org,roles:['COORDINADOR']}});
 assert.equal(r.status,409);
 assert.deepEqual(llamadas,[[{proyectoId:proyecto,organizacionId:org,usuarioId:actor,...body}]]);
});

test('Inyección Proyectos: planificación conserva validación presupuestaria',async()=>{
 const llamadas:unknown[]=[];
 const ctrl=crearControladoresPlanificacionActividad({
  guardarPlanificacionActividad:async(...args)=>{llamadas.push(args);return {tipo:'PRESUPUESTO_INSUFICIENTE'};},
 });
 const auth={sub:actor,organizacionId:org};
 const params={proyectoId:proyecto};
 const body={nombre:'Construcción',estado:'PLANIFICADA',metaCantidad:10,unidadMedida:'viviendas',presupuestoEstimado:100};
 assert.equal((await ejecutar(ctrl.guardarActividadPlanificada,{params,auth,body:{...body,presupuestoEstimado:-1}})).status,400);
 assert.equal(llamadas.length,0);
 const r=await ejecutar(ctrl.guardarActividadPlanificada,{params,auth,body});
 assert.equal(r.status,400);
 assert.match((r.body as {message:string}).message,/supera el saldo disponible/);
 assert.deepEqual((llamadas[0] as unknown[]).slice(0,3),[proyecto,null,org]);
});

test('Inyección Usuarios: credencial temporal exige contraseña actualizada y otra cuenta',async()=>{
 let llamadas=0;
 const ctrl=crearControladoresCredencialesCuentas({
  reemitirCredencialDeCuenta:async()=>{llamadas++;return null;},
 });
 const auth={sub:actor,organizacionId:org,debeCambiarContrasena:true};
 assert.equal((await ejecutar(ctrl.reemitirCredencialCuenta,{params:{usuarioId:proyecto},auth})).status,403);
 assert.equal((await ejecutar(ctrl.reemitirCredencialCuenta,{params:{usuarioId:actor},auth:{...auth,debeCambiarContrasena:false}})).status,409);
 assert.equal(llamadas,0);
 assert.equal((await ejecutar(ctrl.reemitirCredencialCuenta,{params:{usuarioId:proyecto},auth:{...auth,debeCambiarContrasena:false}})).status,403);
 assert.equal(llamadas,1);
});

test('Inyección Usuarios: roles no permiten autoeliminación del administrador ni rol global',async()=>{
 const llamadas:unknown[]=[];
 const ctrl=crearControladoresRoles({
  cambiarRolesUsuario:async(...args)=>{llamadas.push(args);return {estado:'ULTIMO_ADMINISTRADOR'};},
 });
 const auth={sub:actor,organizacionId:org};
 assert.equal((await ejecutar(ctrl.actualizarRolesUsuario,{auth,params:{usuarioId:actor},body:{roles:['CAMPO']}})).status,409);
 assert.equal((await ejecutar(ctrl.actualizarRolesUsuario,{auth,params:{usuarioId:proyecto},body:{roles:['SUPERADMINISTRADOR']}})).status,400);
 assert.equal(llamadas.length,0);
 const r=await ejecutar(ctrl.actualizarRolesUsuario,{auth,params:{usuarioId:proyecto},body:{roles:['CAMPO']}});
 assert.equal(r.status,409);
 assert.deepEqual(llamadas,[[proyecto,['CAMPO'],actor,org]]);
});

test('Inyección Usuarios: retiro protege cuenta propia y conserva último administrador',async()=>{
 const llamadas:unknown[]=[];
 const ctrl=crearControladoresRetiroCuentas({
  retirarCuenta:async(...args)=>{llamadas.push(args);return {estado:'ULTIMO_ADMINISTRADOR'};},
 });
 const auth={sub:actor,organizacionId:org};
 assert.equal((await ejecutar(ctrl.retirarCuentaUsuario,{auth,params:{usuarioId:actor}})).status,409);
 assert.equal(llamadas.length,0);
 const r=await ejecutar(ctrl.retirarCuentaUsuario,{auth,params:{usuarioId:proyecto}});
 assert.equal(r.status,409);
 assert.deepEqual(llamadas,[[proyecto,actor,org]]);
});

test('Inyección Usuarios: edición normaliza correo y conserva el aislamiento organizacional',async()=>{
 const llamadas:unknown[]=[];
 const ctrl=crearControladoresEdicionCuentas({
  cambiarNombreCuenta:async()=>({estado:'NO_ENCONTRADO'}),
  cambiarEmailCuenta:async(...args)=>{llamadas.push(args);return {estado:'NO_ENCONTRADO'};},
 });
 const r=await ejecutar(ctrl.editarEmailCuenta,{auth:{sub:actor,organizacionId:org},params:{usuarioId:proyecto},body:{email:' PERSONA@EXAMPLE.COM ',organizacionId:'otra'}});
 assert.equal(r.status,404);
 assert.deepEqual(llamadas,[[proyecto,'persona@example.com',actor,org]]);
});

test('Arquitectura Usuarios: router delega composición sin acceso directo al pool',()=>{
 const codigo=readFileSync(new URL('../src/modules/usuarios/usuarios.routes.ts',import.meta.url),'utf8');
 assert.doesNotMatch(codigo,/databasePool|config\/database|\.query\(/);
 assert.ok(codigo.includes('./usuarios.composition.js'));
});

test('Familias: servicio de registro conserva contexto y resultados de persistencia',async()=>{
 const {crearServicioFamilias}=await import('../src/modules/familias/familias.service.js');
 const {camposFamilia}=await import('../src/modules/familias/familias.domain.js');
 const llamadas:unknown[][]=[];
 const datos=camposFamilia({comunidadId:proyecto,nombreReferencia:' Familia de prueba '});
 const servicio=crearServicioFamilias({
  consultarComunidades:async(...args)=>{llamadas.push(args);return [];},
  consultarFamilias:async(...args)=>{llamadas.push(args);return [];},
  consultarFamilia:async(...args)=>{llamadas.push(args);return null;},
  insertarFamilia:async(...args)=>{llamadas.push(args);return {id:actor};},
  editarFamilia:async(...args)=>{llamadas.push(args);return false;},
 });
 assert.deepEqual(await servicio.listarComunidadesFamilia(org),[]);
 assert.deepEqual(await servicio.listarFamilias(org),[]);
 assert.equal(await servicio.obtenerFamilia(actor,'otra'),null);
 assert.deepEqual(await servicio.crearFamilia(datos,org),{id:actor});
 assert.equal(await servicio.actualizarFamilia(actor,datos,false,'otra'),false);
 assert.deepEqual(llamadas,[[org],[org],[actor,'otra'],[datos,org],[actor,datos,false,'otra']]);
});
test('Familias: servicio de asignaciones conserva actor, organización y resultado transaccional',async()=>{
 const {crearServicioAsignacionesFamilia}=await import('../src/modules/familias/asignaciones-familias.service.js');
 const llamadas:unknown[][]=[];
 const servicio=crearServicioAsignacionesFamilia({
  consultarBrigadas:async(...args)=>{llamadas.push(args);return [];},
  persistirAsignacion:async(...args)=>{llamadas.push(args);return {estado:'BRIGADA_NO_ELEGIBLE'};},
 });
 assert.deepEqual(await servicio.listarBrigadasElegibles(actor,proyecto,org),[]);
 assert.deepEqual(await servicio.asignarBrigadaFamiliar(actor,proyecto,null,actor,org),{estado:'BRIGADA_NO_ELEGIBLE'});
 assert.deepEqual(llamadas,[[actor,proyecto,org],[actor,proyecto,null,actor,org]]);
});
test('Familias: registro y asignaciones no importan infraestructura PostgreSQL',()=>{
 for(const nombre of ['familias','asignaciones-familias']){
  const fuente=readFileSync(new URL('../src/modules/familias/'+nombre+'.service.ts',import.meta.url),'utf8');
  assert.doesNotMatch(fuente,/databasePool|config\/database|\.query\(|from ['"]pg['"]/);
 }
});

test('ADR-006 Usuarios: consultas mediante puertos preservan catálogo y tenant',async()=>{
 const {crearServicioUsuarios}=await import('../src/modules/usuarios/usuarios.service.js');
 const {crearControladoresUsuarios}=await import('../src/modules/usuarios/usuarios.controller.js');
 const llamadas:string[]=[];
 const roles=[{nombre:'CAMPO',activo:true,permisos:[]}];
 const cuentas=[{id:actor,email:'prueba@example.org'}];
 const servicio=crearServicioUsuarios({
  consultarCatalogoRoles:async()=>({rows:roles}),
  consultarCuentasOrganizacion:async(tenant)=>{llamadas.push(tenant);return {rows:cuentas};},
 });
 assert.deepEqual(await servicio.listarRolesDisponibles(),roles);
 const ctrl=crearControladoresUsuarios(servicio);
 const r=await ejecutar(ctrl.obtenerCuentasUsuarios,{auth:{organizacionId:org},body:{organizacionId:'otra'}});
 assert.equal(r.status,200);
 assert.deepEqual(r.body,{cuentas});
 assert.equal(r.headers['Cache-Control'],'no-store');
 assert.deepEqual(llamadas,[org]);
 assert.equal((await ejecutar(crearControladoresUsuarios(null).obtenerCuentasUsuarios,{})).status,503);
});

test('ADR-006 Usuarios: composición conserva consultas parametrizadas y exclusión de cuentas globales',async()=>{
 const {componerServicioUsuarios}=await import('../src/modules/usuarios/usuarios.composition.js');
 const llamadas:{sql:string;params?:unknown[]}[]=[];
 const db={query:async(sql:string,params?:unknown[])=>{llamadas.push({sql,params});return {rows:[]};}};
 const servicio=componerServicioUsuarios(db as unknown as import('pg').Pool);
 assert.deepEqual(await servicio.listarRolesDisponibles(),[]);
 assert.deepEqual(await servicio.listarCuentasOrganizacion(org),[]);
 assert.equal(llamadas.length,2);
 assert.deepEqual(llamadas[1].params,[org]);
 assert.match(llamadas[1].sql,/u\.organizacion_id=\$1/);
 assert.match(llamadas[1].sql,/SUPERADMINISTRADOR/);
 const fuente=readFileSync(new URL('../src/modules/usuarios/usuarios.service.ts',import.meta.url),'utf8');
 assert.doesNotMatch(fuente,/databasePool|config\/database|\.repository\.js|from ['"]pg['"]|\.query\(/);
});

test('ADR-006 Usuarios cuentas: administrador inactivo impide persistir una cuenta',async()=>{
 const {crearServicioCuentas,AdministradorInactivoError}=await import('../src/modules/usuarios/cuentas.service.js');
 const llamadas:unknown[][]=[];
 const servicio=crearServicioCuentas({
  verificarAdministradorActual:async(...args)=>{llamadas.push(args);return false;},
  insertarCuentaOrganizacion:async()=>{assert.fail('No debe insertar cuentas');},
 });
 await assert.rejects(servicio.crearCuentaOrganizacion({email:'prueba@example.org',roles:['CAMPO'],nombreVisible:'Nombre Prueba'},actor,org),AdministradorInactivoError);
 assert.deepEqual(llamadas,[[actor,org]]);
 const fuente=readFileSync(new URL('../src/modules/usuarios/cuentas.service.ts',import.meta.url),'utf8');
 assert.doesNotMatch(fuente,/databasePool|config\/database|\.repository\.js|from ['"]pg['"]|\.query\(/);
});

test('ADR-006 Usuarios cuentas: composición conserva verificación institucional del administrador',async()=>{
 const {componerServicioCuentas}=await import('../src/modules/usuarios/usuarios.composition.js');
 const {AdministradorInactivoError}=await import('../src/modules/usuarios/cuentas.service.js');
 const llamadas:{sql:string;params?:unknown[]}[]=[];
 const db={query:async(sql:string,params?:unknown[])=>{llamadas.push({sql,params});return {rows:[]};}};
 const servicio=componerServicioCuentas(db as unknown as import('pg').Pool);
 await assert.rejects(servicio.crearCuentaOrganizacion({email:'prueba@example.org',roles:['CAMPO'],nombreVisible:'Nombre Prueba'},actor,org),AdministradorInactivoError);
 assert.equal(llamadas.length,1);
 assert.deepEqual(llamadas[0].params,[actor,org]);
 assert.match(llamadas[0].sql,/u\.organizacion_id=\$2/);
 assert.match(llamadas[0].sql,/r\.nombre='ADMINISTRADOR'/);
});

test('ADR-006 Usuarios edición: servicio conserva actor, tenant y resultados sin infraestructura',async()=>{
 const {crearServicioEdicionCuentas}=await import('../src/modules/usuarios/edicion-cuentas.service.js');
 const llamadas:unknown[][]=[];
 const servicio=crearServicioEdicionCuentas({
  actualizarNombreCuenta:async(...args)=>{llamadas.push(args);return {estado:'CUENTA_PROTEGIDA'};},
  actualizarEmailCuenta:async(...args)=>{llamadas.push(args);return {estado:'NO_ENCONTRADO'};},
 });
 assert.deepEqual(await servicio.cambiarNombreCuenta(proyecto,'Nombre Prueba',actor,org),{estado:'CUENTA_PROTEGIDA'});
 assert.deepEqual(await servicio.cambiarEmailCuenta(proyecto,'prueba@example.org',actor,org),{estado:'NO_ENCONTRADO'});
 assert.deepEqual(llamadas,[[proyecto,'Nombre Prueba',actor,org],[proyecto,'prueba@example.org',actor,org]]);
 const fuente=readFileSync(new URL('../src/modules/usuarios/edicion-cuentas.service.ts',import.meta.url),'utf8');
 assert.doesNotMatch(fuente,/databasePool|config\/database|\.repository\.js|from ['"]pg['"]|\.query\(/);
});

test('ADR-006 Usuarios edición: composición conserva rechazo institucional y rollback',async()=>{
 const {componerServicioEdicionCuentas}=await import('../src/modules/usuarios/usuarios.composition.js');
 const llamadas:{sql:string;params?:unknown[]}[]=[];
 let liberaciones=0;
 const db={connect:async()=>({
  query:async(sql:string,params?:unknown[])=>{
   llamadas.push({sql,params});
   const rows=sql.includes('FROM organizaciones')?[{id:org}]:[];
   return {rows,rowCount:rows.length};
  },
  release:()=>{liberaciones++;},
 })};
 const servicio=componerServicioEdicionCuentas(db as unknown as import('pg').Pool);
 for(const ejecutar of [()=>servicio.cambiarNombreCuenta(proyecto,'Nombre Prueba',actor,org),()=>servicio.cambiarEmailCuenta(proyecto,'prueba@example.org',actor,org)]){
  llamadas.length=0;
  assert.deepEqual(await ejecutar(),{estado:'ADMINISTRACION_NO_AUTORIZADA'});
  assert.equal(llamadas[0].sql,'BEGIN');
  assert.deepEqual(llamadas[1].params,[org]);
  assert.deepEqual(llamadas[2].params,[actor,org]);
  assert.equal(llamadas.at(-1)?.sql,'ROLLBACK');
  assert.equal(llamadas.some(c=>/^\s*(INSERT|UPDATE|DELETE)\b/i.test(c.sql)),false);
 }
 assert.equal(liberaciones,2);
});

test('ADR-006 Usuarios credenciales: servicio independiente rechaza administrador no autorizado sin emitir',async()=>{
 const {crearServicioCredencialesCuentas}=await import('../src/modules/usuarios/credenciales-cuentas.service.js');
 const llamadas:unknown[][]=[];
 const servicio=crearServicioCredencialesCuentas({
  verificarAdministradorActual:async(...args)=>{llamadas.push(args);return false;},
  reemitirCredencialTemporalAdministrador:async()=>{assert.fail('No debe emitir credenciales');},
 });
 assert.equal(await servicio.reemitirCredencialDeCuenta(org,proyecto,actor),null);
 assert.deepEqual(llamadas,[[actor,org]]);
 const fuente=readFileSync(new URL('../src/modules/usuarios/credenciales-cuentas.service.ts',import.meta.url),'utf8');
 assert.doesNotMatch(fuente,/databasePool|config\/database|\.repository\.js|from ['"]pg['"]|\.query\(/);
});

test('ADR-006 Usuarios credenciales: composición verifica administrador y tenant antes de abrir transacción',async()=>{
 const {componerServicioCredencialesCuentas}=await import('../src/modules/usuarios/usuarios.composition.js');
 const llamadas:{sql:string;params?:unknown[]}[]=[];
 const db={
  query:async(sql:string,params?:unknown[])=>{llamadas.push({sql,params});return {rows:[]};},
  connect:async()=>{assert.fail('No debe abrir transacción');},
 } as unknown as import('pg').Pool;
 assert.equal(await componerServicioCredencialesCuentas(db).reemitirCredencialDeCuenta(org,proyecto,actor),null);
 assert.equal(llamadas.length,1);
 assert.deepEqual(llamadas[0].params,[actor,org]);
 assert.match(llamadas[0].sql,/u\.organizacion_id=\$2/);
 assert.match(llamadas[0].sql,/r\.nombre='ADMINISTRADOR'/);
});
