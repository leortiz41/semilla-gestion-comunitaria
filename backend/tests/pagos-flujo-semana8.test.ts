import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createServer} from 'node:http';
import type {AddressInfo} from 'node:net';
import express from 'express';
import {PGlite} from '@electric-sql/pglite';
import type {Pool} from 'pg';
import {crearAutenticacion} from '../src/middleware/auth.middleware.js';
import {createAccessToken} from '../src/security/token.js';
import {componerPagos} from '../src/modules/pagos/pagos.composition.js';
import {crearRouterPagosOperaciones} from '../src/modules/pagos/pagos-operaciones.routes.js';
import {crearRouterInternas} from '../src/modules/notificaciones/internas.routes.js';
import {registrarNuevaSolicitudPago,registrarRevisionPago} from '../src/modules/notificaciones/internas.repository.js';
import {consultarResumenPagos} from '../src/modules/pagos/pagos.repository.js';
import type {AlmacenamientoPagos} from '../src/modules/pagos/almacenamiento-pagos.port.js';

test('Semana 8 E2E Pagos: solicitud, aprobación, evidencia, confirmación, saldo y aislamiento',async()=>{
 const anterior=process.env.JWT_SECRET;
 process.env.JWT_SECRET='clave-exclusiva-de-pruebas-financieras-semana-ocho';
 const db=new PGlite();
 const server=createServer();
 const objetos=new Map<string,{datos:Buffer;mime:string}>();
 const storage:AlmacenamientoPagos={
  disponible:()=>true,
  cargar:async(clave,mime,datos)=>{objetos.set(clave,{mime,datos:Buffer.from(datos)});},
  verificar:async(clave,mime)=>objetos.get(clave)?.mime===mime,
  leer:async clave=>{const objeto=objetos.get(clave);assert.ok(objeto);return objeto;},
  eliminar:async clave=>{objetos.delete(clave);},
 };
 try{
  for(const nombre of ['001_esquema_inicial','002_configurar_roles_permisos','003_multi_organizacion_base','004_aislamiento_territorial','030_proveedores_multitenant','031_tipos_proveedores_personalizados','032_flujo_autorizacion_pagos','034_restricciones_permisos_usuarios_tenant','035_permisos_roles_tenant','048_recuperacion_contrasena','037_perfiles_usuarios','039_solicitudes_pago_por_roles','040_evidencias_desembolsos','041_confirmacion_documentada_desembolsos','042_notificaciones_multicanal','044_notificaciones_internas']){
   await db.exec(readFileSync(new URL('../../database/sql/'+nombre+'.sql',import.meta.url),'utf8').replaceAll('CREATE EXTENSION IF NOT EXISTS pgcrypto;',''));
  }
  const id=async(sql:string,args:unknown[]=[])=>{
   const r=await db.query<{id:string}>(sql,args);assert.ok(r.rows[0]);return r.rows[0].id;
  };
  const org=await id("SELECT id FROM organizaciones WHERE slug='ministerio-sal-y-luz'");
  const externa=await id("INSERT INTO organizaciones(nombre,slug) VALUES('Organizacion B','semilla-pagos-e2e-b') RETURNING id");
  const token=async(rol:string,tenant:string,email:string)=>{
   const usuario=await id('INSERT INTO usuarios(email,hash_contrasena,organizacion_id) VALUES($1,$2,$3) RETURNING id',[email,'hash-prueba',tenant]);
   await db.query('INSERT INTO usuarios_roles(usuario_id,rol_id) SELECT $1,id FROM roles WHERE nombre=$2',[usuario,rol]);
   return createAccessToken({usuarioId:usuario,email,organizacionId:tenant,roles:[],permisos:[],debeCambiarContrasena:false});
  };
  const campo=await token('CAMPO',org,'campo@pagos.test');
  const coord=await token('COORDINADOR',org,'coord@pagos.test');
  const admin=await token('ADMINISTRADOR',org,'admin@pagos.test');
  const otro=await token('ADMINISTRADOR',externa,'externo@pagos.test');
  const comunidad=await id("INSERT INTO comunidades(nombre,municipio,departamento,organizacion_id) VALUES('Comunidad prueba','Municipio','Cortés',$1) RETURNING id",[org]);
  const proyecto=await id("INSERT INTO proyectos(comunidad_id,nombre,tipo,fecha_inicio,presupuesto_asignado) VALUES($1,'Proyecto prueba','EDUCACION_FORMAL',CURRENT_DATE,2710) RETURNING id",[comunidad]);
  const proveedor=await id("INSERT INTO proveedores(nombre_comercial,organizacion_id) VALUES('Proveedor prueba',$1) RETURNING id",[org]);
  const proveedorAjeno=await id("INSERT INTO proveedores(nombre_comercial,organizacion_id) VALUES('Proveedor externo',$1) RETURNING id",[externa]);
  const query=async(sql:string,args?:unknown[])=>{
   const res=await db.query(sql,args);return {...res,rowCount:res.rows.length||res.affectedRows||0};
  };
  const pool={query,connect:async()=>({query,release:()=>{}})} as unknown as Pool;
  const app=express();app.use(express.json());
  app.use('/api/notificaciones/internas',crearRouterInternas(pool));
  app.use('/api/pagos',crearRouterPagosOperaciones(crearAutenticacion(pool),
    componerPagos(pool,storage,undefined,registrarRevisionPago,registrarNuevaSolicitudPago)));
  server.on('request',app);
  await new Promise<void>((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  const base='http://127.0.0.1:'+(server.address() as AddressInfo).port+'/api/pagos';
  const http=async(path:string,actor:string,method='POST',body?:object|Buffer,mime='application/json')=>{
   const resp=await fetch(base+path,{method,headers:{Authorization:'Bearer '+actor,...(body?{'Content-Type':mime}:{})},...(body?{body:Buffer.isBuffer(body)?new Uint8Array(body):JSON.stringify(body)}:{})});
   return resp;
  };
  const esperar=async(resp:Response,status:number)=>{
   assert.equal(resp.status,status,await resp.clone().text());return resp;
  };
  const datos={proyectoId:proyecto,destinatarioTipo:'PROVEEDOR',destinatarioId:proveedor,concepto:'Materiales de prueba',monto:2710};
  await esperar(await http('/solicitudes',campo,'POST',{...datos,monto:-1}),400);
  await esperar(await http('/solicitudes',campo,'POST',{...datos,destinatarioId:proveedorAjeno}),409);
  await esperar(await http('/solicitudes',otro,'POST',datos),404);
  const solicitud=(await (await esperar(await http('/solicitudes',campo,'POST',datos),201)).json()).id;
  const resumenCampo=async()=> (await consultarResumenPagos(pool,org)).solicitudes.find(s=>s.id===solicitud);
  assert.equal((await resumenCampo()).solicitanteNombre,null);
  await db.query(`INSERT INTO perfiles_usuarios(usuario_id,organizacion_id,nombre_visible)
   SELECT id,$1,'María López' FROM usuarios WHERE email='campo@pagos.test'`,[externa]);
  assert.equal((await resumenCampo()).solicitanteNombre,null);
  await db.query('UPDATE perfiles_usuarios SET organizacion_id=$1 WHERE organizacion_id=$2',[org,externa]);
  const autor=await resumenCampo();
  assert.equal(autor.solicitanteNombre,'María López');
  assert.equal(autor.solicitante,'campo@pagos.test');
  const avisos=async(actor:string)=>{
   const res=await fetch(new URL('/api/notificaciones/internas',base),{headers:{Authorization:'Bearer '+actor}});
   await esperar(res,200);
   return (await res.json()).notificaciones as {tipo:string;referenciaId:string;destinoPago:unknown}[];
  };
  const detalle=async(actor:string,id:string)=>{
   const res=await esperar(await http('/solicitudes/'+id,actor,'GET'),200);
   assert.match(res.headers.get('cache-control')??'',/no-store/);
   return res.json();
  };
  const destino={solicitudId:solicitud,proyecto:'Proyecto prueba',concepto:datos.concepto,estado:'SOLICITADA'};
  assert.deepEqual((await avisos(coord))[0].destinoPago,destino);
  assert.deepEqual(await avisos(otro),[]);
  assert.equal((await detalle(coord,solicitud)).puedeRevisar,true);
  assert.equal((await detalle(campo,solicitud)).puedeRevisar,false);
  const otroCampo=await token('CAMPO',org,'campo2@pagos.test');
  await esperar(await http('/solicitudes/'+solicitud,otroCampo,'GET'),404);
  await esperar(await http('/solicitudes/'+solicitud,otro,'GET'),404);
  await esperar(await http('/solicitudes/invalida',admin,'GET'),400);
  const revisar='/solicitudes/'+solicitud+'/revisar';
  await esperar(await http(revisar,campo,'POST',{estado:'APROBADA'}),403);
  await esperar(await http(revisar,otro,'POST',{estado:'APROBADA'}),404);
  await esperar(await http(revisar,coord,'POST',{estado:'APROBADA'}),200);
  assert.deepEqual((await avisos(campo))[0].destinoPago,{...destino,estado:'APROBADA'});
  assert.deepEqual((await avisos(admin))[0].destinoPago,{...destino,estado:'APROBADA'});
  assert.equal((await detalle(admin,solicitud)).puedeRevisar,false);
  assert.equal((await detalle(campo,solicitud)).solicitud.monto,datos.monto);
  await esperar(await http(revisar,admin,'POST',{estado:'APROBADA'}),409);
  const rutaAbonos='/solicitudes/'+solicitud+'/abonos';
  const abonar=async(monto:number)=>http(rutaAbonos,coord,'POST',{monto,metodo:'EFECTIVO',referencia:'PRUEBA'});
  const entrega={fechaEntrega:'2026-01-01',receptor:'Receptor de prueba',observaciones:'Solo prueba aislada'};
  const saldo=async()=>{
   const r=await db.query<{estado:string;confirmado:number}>(`SELECT sp.estado,COALESCE(SUM(pa.monto) FILTER(WHERE pa.estado_pago='CONFIRMADO'),0)::float8 AS confirmado FROM solicitudes_pago sp LEFT JOIN pagos pa ON pa.solicitud_pago_id=sp.id WHERE sp.id=$1 GROUP BY sp.id`,[solicitud]);
   return r.rows[0];
  };
  const abono=(await (await esperar(await abonar(2000),201)).json()).id;
  const ruta='/abonos/'+abono;
  await esperar(await abonar(710.01),409);
  await esperar(await http(ruta+'/confirmar',admin,'POST',entrega),409);
  assert.deepEqual(await saldo(),{estado:'APROBADA',confirmado:0});
  const pdf=Buffer.from('%PDF-1.4\n% fixture de prueba\n%%EOF');
  const evidenciar=async(pago:string)=>http('/abonos/'+pago+'/evidencias?tipo=RECIBO_FIRMADO',coord,'POST',pdf,'application/pdf');
  await esperar(await http(ruta+'/evidencias?tipo=RECIBO_FIRMADO',coord,'POST',Buffer.from('<html>falso</html>'),'application/pdf'),400);
  assert.equal(objetos.size,0);
  const evidencia=(await (await esperar(await evidenciar(abono),201)).json()).id;
  assert.equal(objetos.size,1);
  await esperar(await http(ruta+'/evidencias',otro,'GET'),404);
  await esperar(await http(ruta+'/evidencias/'+evidencia+'/archivo',otro,'GET'),404);
  const descarga=await esperar(await http(ruta+'/evidencias/'+evidencia+'/archivo',admin,'GET'),200);
  assert.equal(descarga.headers.get('x-content-type-options'),'nosniff');
  assert.match(descarga.headers.get('content-disposition')??'',/^attachment/);
  assert.deepEqual(Buffer.from(await descarga.arrayBuffer()),pdf);
  await esperar(await http(ruta+'/confirmar',coord,'POST',entrega),403);
  await esperar(await http(ruta+'/confirmar',otro,'POST',entrega),404);
  await esperar(await http(ruta+'/confirmar',admin,'POST',entrega),200);
  assert.deepEqual(await saldo(),{estado:'APROBADA',confirmado:2000});
  await esperar(await http(ruta+'/evidencias/'+evidencia,admin,'DELETE'),409);
  await esperar(await http(ruta+'/confirmar',admin,'POST',entrega),409);
  const segundo=(await (await esperar(await abonar(710),201)).json()).id;
  await esperar(await evidenciar(segundo),201);
  await esperar(await http('/abonos/'+segundo+'/confirmar',admin,'POST',entrega),200);
  assert.deepEqual(await saldo(),{estado:'PAGADA',confirmado:2710});
  await esperar(await abonar(0.01),409);
  const eventos=await db.query<{accion:string;cantidad:number}>(`SELECT accion,COUNT(*)::int AS cantidad FROM bitacora_auditoria WHERE entidad_id=ANY($1::uuid[]) GROUP BY accion`,[[solicitud,abono,segundo]]);
  const conteo=Object.fromEntries(eventos.rows.map(x=>[x.accion,x.cantidad]));
  assert.deepEqual(conteo,{SOLICITAR_PAGO:1,REVISAR_SOLICITUD:1,REGISTRAR_ABONO:2,ADJUNTAR_EVIDENCIA_PAGO:2,CONFIRMAR_ABONO:2});
  assert.equal((await detalle(campo,solicitud)).solicitud.estado,'PAGADA');

  // Dos solicitudes con igual concepto y proyecto se distinguen por su referencia.
  const rechazada=(await (await esperar(await http('/solicitudes',campo,'POST',datos),201)).json()).id;
  const motivo='Falta la cotización actualizada.';
  await esperar(await http('/solicitudes/'+rechazada+'/revisar',admin,'POST',{estado:'RECHAZADA',motivo}),200);
  const aviso=(await avisos(campo)).find(n=>n.tipo==='PAGO_RECHAZADO');
  assert.deepEqual(aviso?.destinoPago,{...destino,solicitudId:rechazada,estado:'RECHAZADA'});
  assert.ok(!JSON.stringify(aviso).includes(motivo));
  await db.query(`INSERT INTO solicitudes_pago(proyecto_id,proveedor_id,concepto,valor_solicitado,fecha_solicitud)
   SELECT $1,$2,'Solicitud posterior',1,CURRENT_DATE+1 FROM generate_series(1,251)`,[proyecto,proveedor]);
  assert.ok(!(await consultarResumenPagos(pool,org)).solicitudes.some(s=>s.id===rechazada));
  assert.equal((await detalle(campo,rechazada)).solicitud.motivoRevision,motivo);
  // Se retira el permiso al mismo usuario después del aviso, sin cambiar su token.
  await db.query(`INSERT INTO usuarios_permisos_restringidos(organizacion_id,usuario_id,permiso_id,actualizado_por_usuario_id)
   SELECT $1,u.id,p.id,a.id FROM usuarios u CROSS JOIN permisos p CROSS JOIN usuarios a
   WHERE u.email='coord@pagos.test' AND a.email='admin@pagos.test' AND p.codigo='pagos.gestionar'`,[org]);
  assert.ok((await avisos(coord)).every(n=>n.destinoPago===null));
  await esperar(await http('/solicitudes/'+rechazada,coord,'GET'),404);
 }finally{
  await new Promise<void>(resolve=>server.close(()=>resolve()));
  await db.close();
  if(anterior===undefined)delete process.env.JWT_SECRET;else process.env.JWT_SECRET=anterior;
 }
});
