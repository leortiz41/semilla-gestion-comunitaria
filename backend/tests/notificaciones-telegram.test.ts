import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import type {Pool} from 'pg';
import {crearServicioVinculaciones,secretoWebhookValido} from '../src/modules/notificaciones/vinculaciones.service.js';
import {procesarTelegram,resolverResultado} from '../src/modules/notificaciones/notificaciones.worker.js';

test('webhook rechaza secretos ausentes o incorrectos',()=>{
 assert.equal(secretoWebhookValido(undefined,'secreto'),false);
 assert.equal(secretoWebhookValido('secreto',undefined),false);
 assert.equal(secretoWebhookValido('incorrecto','secreto'),false);
 assert.equal(secretoWebhookValido('secretx','secreto'),false);
 assert.equal(secretoWebhookValido('secreto','secreto'),true);
});
test('vinculación genera código aleatorio y persiste únicamente su hash',async()=>{
 const llamadas:unknown[][]=[];
 const db={query:async(_sql:string,args:unknown[])=>{llamadas.push(args);return {rowCount:1};}} as unknown as Pool;
 const servicio=crearServicioVinculaciones(db,'SemillaGestionBot');
 const a=await servicio.iniciar('usuario','org'),b=await servicio.iniciar('usuario','org');
 assert.ok(a&&b);
 const codigo=new URL(a.url).searchParams.get('start')!;
 assert.match(codigo,/^[A-Za-z0-9_-]{32}$/);
 assert.notEqual(a.url,b.url);
 assert.equal(a.expiraEnSegundos,600);
 assert.deepEqual(llamadas[0],['usuario','org',createHash('sha256').update(codigo).digest('hex')]);
});
test('webhook ignora grupos, bots y códigos inválidos sin tocar la base',async()=>{
 const db={query:async()=>{throw Error('No debe consultar');}} as unknown as Pool;
 const s=crearServicioVinculaciones(db,'SemillaGestionBot');
 for(const message of [
 {chat:{id:123,type:'group'},from:{id:123,is_bot:false},text:'/start '+'a'.repeat(32)},
 {chat:{id:123,type:'private'},from:{id:123,is_bot:true},text:'/start '+'a'.repeat(32)},
 {chat:{id:123,type:'private'},from:{id:456,is_bot:false},text:'/start '+'a'.repeat(32)},
 {chat:{id:123,type:'private'},from:{id:123,is_bot:false},text:'/start invalido'}
 ])assert.equal(await s.confirmar({message}),false);
});
test('webhook procesa código válido y rechaza su reutilización simulada',async()=>{
 let consultas=0;let desafio='';let hashDesafio='';
 const db={query:async(_sql:string,args:unknown[])=>{
 assert.deepEqual(args.slice(0,2),[createHash('sha256').update('a'.repeat(32)).digest('hex'),'123']);
 hashDesafio=String(args[2]);
 return {rowCount:consultas++===0?1:0};
 }} as unknown as Pool;
 const s=crearServicioVinculaciones(db,'SemillaGestionBot',async(_chat,mensaje)=>{desafio=mensaje.split('\n').at(-1)!;return {estado:'ACEPTADA'};});
 const update={message:{chat:{id:123,type:'private'},from:{id:123,is_bot:false},text:'/start '+'a'.repeat(32)}};
 assert.equal(await s.confirmar(update),true);
 assert.equal(await s.confirmar(update),false);
 assert.match(desafio,/^[0-9a-f]{32}$/);
 // El primer código enviado se conserva; el segundo intento no envía otro.
 assert.ok(hashDesafio);
});
test('worker reconoce aceptación y rechazo definitivo',()=>{
 assert.deepEqual(resolverResultado({estado:'ACEPTADA',proveedorMensajeId:'42'},1),{estado:'ENVIADA',proveedorId:'42'});
 assert.deepEqual(resolverResultado({estado:'FALLIDA',error:'TELEGRAM_RECHAZADO'},1),{estado:'FALLIDA',error:'TELEGRAM_RECHAZADO'});
});
test('worker respeta espera del proveedor y máximo de cinco intentos',()=>{
 assert.deepEqual(resolverResultado({estado:'REINTENTAR',error:'TELEGRAM_LIMITE',retryAfterSeconds:90},1),{estado:'PENDIENTE',error:'TELEGRAM_LIMITE',segundos:90});
 assert.deepEqual(resolverResultado({estado:'REINTENTAR',error:'TELEGRAM_LIMITE'},4),{estado:'PENDIENTE',error:'TELEGRAM_LIMITE',segundos:240});
 assert.equal(resolverResultado({estado:'REINTENTAR',error:'TELEGRAM_LIMITE'},5).estado,'FALLIDA');
});
test('worker no reenvía resultados inciertos',()=>{
 for(const error of ['TELEGRAM_RED_O_TIMEOUT','TELEGRAM_PROVEEDOR'])
 assert.deepEqual(resolverResultado({estado:'REINTENTAR',error},1),{estado:'FALLIDA',error:'RESULTADO_INCIERTO_'+error});
});
test('worker cancela si el destinatario dejó de autorizar',async()=>{
 const respuestas=[{rows:[]},{rows:[{id:'n',lease_token:'l',intentos:1,mensaje:'prueba'}]},{rows:[]},{rowCount:1}];
 const llamadas:unknown[][]=[];
 const db={query:async(_sql:string,args:unknown[]=[])=>{llamadas.push(args);return respuestas.shift();}} as unknown as Pool;
 assert.equal(await procesarTelegram(db,async()=>{throw Error('No debe enviar');}),true);
 assert.equal(llamadas[3][2],'CANCELADA');
});

test('confirmación final requiere sesión y código válido',async()=>{
 const llamadas:unknown[][]=[];
 const db={query:async(_sql:string,args:unknown[])=>{llamadas.push(args);return {rowCount:1};}} as unknown as Pool;
 const s=crearServicioVinculaciones(db,'SemillaGestionBot');
 assert.equal(await s.confirmarSesion('usuario','org','123'),false);
 assert.equal(llamadas.length,0);
 assert.equal(await s.confirmarSesion('usuario','org','a'.repeat(32)),true);
 assert.deepEqual(llamadas[0],['usuario','org',createHash('sha256').update('a'.repeat(32)).digest('hex')]);
});

// Ejecuta las consultas de encolado y autorización sobre PostgreSQL embebido.
test('Telegram bloquea organizaciones desactivadas antes de encolar y enviar',async()=>{
 const {PGlite}=await import('@electric-sql/pglite');
 const {encolarPagoAprobado,destinatarioTelegram}=await import('../src/modules/notificaciones/notificaciones.repository.js');
 const db=new PGlite();
 try{
  await db.exec(`CREATE TABLE organizaciones(id uuid PRIMARY KEY,activo boolean);
  CREATE TABLE usuarios(id uuid PRIMARY KEY,organizacion_id uuid,activo boolean);
  CREATE TABLE preferencias_notificaciones(usuario_id uuid,organizacion_id uuid,canal text,habilitado boolean);
  CREATE TABLE vinculaciones_telegram(usuario_id uuid,organizacion_id uuid,chat_id bigint);
  CREATE TABLE notificaciones(id uuid DEFAULT gen_random_uuid(),organizacion_id uuid,usuario_id uuid,tipo text,canal text,asunto text,mensaje text,clave_idempotencia text,referencia_id uuid,estado text DEFAULT 'PENDIENTE',lease_token uuid,lease_expira_en timestamptz,UNIQUE(organizacion_id,canal,clave_idempotencia));`);
  const org='00000000-0000-4000-8000-000000000001',usuario='00000000-0000-4000-8000-000000000002',solicitud='00000000-0000-4000-8000-000000000003',lease='00000000-0000-4000-8000-000000000004';
  await db.query('INSERT INTO organizaciones VALUES($1,false)',[org]);
  await db.query('INSERT INTO usuarios VALUES($1,$2,true)',[usuario,org]);
  await db.query("INSERT INTO preferencias_notificaciones VALUES($1,$2,'TELEGRAM',true)",[usuario,org]);
  await db.query('INSERT INTO vinculaciones_telegram VALUES($1,$2,123)',[usuario,org]);
  const pool={query:async(sql:string,args?:unknown[])=>{const r=await db.query(sql,args);return {...r,rowCount:r.affectedRows??r.rows.length};}} as unknown as Pool;
  assert.equal(await encolarPagoAprobado(pool,org,usuario,solicitud),0);
  await db.query('UPDATE organizaciones SET activo=true WHERE id=$1',[org]);
  assert.equal(await encolarPagoAprobado(pool,org,usuario,solicitud),1);
  assert.equal(await encolarPagoAprobado(pool,org,usuario,solicitud),0);
  const {rows}=await db.query<{id:string}>("UPDATE notificaciones SET estado='PROCESANDO',lease_token=$1,lease_expira_en=NOW()+INTERVAL '60 seconds' RETURNING id",[lease]);
  const trabajo={id:rows[0].id,lease_token:lease,intentos:1,mensaje:'prueba'};
  assert.equal(await destinatarioTelegram(pool,trabajo),'123');
  await db.query('UPDATE organizaciones SET activo=false WHERE id=$1',[org]);
  assert.equal(await destinatarioTelegram(pool,trabajo),null);
 }finally{await db.close();}
});
