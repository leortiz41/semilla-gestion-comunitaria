import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import type {Pool} from 'pg';
import {crearServicioAuth} from '../src/modules/auth/auth.service.js';
import {crearServicioRecuperacion} from '../src/modules/auth/recuperacion/recuperacion.service.js';
import {configuracionRecuperacion} from '../src/modules/auth/recuperacion/recuperacion.config.js';
import {hashPassword} from '../src/security/password.js';
import {verifyAccessToken} from '../src/security/token.js';
import {crearAutenticacion} from '../src/middleware/auth.middleware.js';
import {crearControladoresAuth} from '../src/modules/auth/auth.controller.js';
import {crearRouterAuth} from '../src/modules/auth/auth.routes.js';
import express from 'express';
import type {AddressInfo} from 'node:net';

test('configuración de recuperación: opt-in, HTTPS y origen confiable',()=>{
 const env={RECUPERACION_ENABLED:'true',RESEND_API_KEY:'fake',RESEND_FROM:'prueba@example.test',JWT_SECRET:'secreto-de-pruebas-de-mas-de-32-caracteres',NODE_ENV:'production',FRONTEND_URL:'https://semilla.example.test',RECUPERACION_ORIGEN:'https://semilla.example.test'};
 assert.equal(configuracionRecuperacion(env)?.origen,env.FRONTEND_URL);
 for(const RECUPERACION_ORIGEN of ['https://ajeno.example.test','http://semilla.example.test','https://semilla.example.test/path','https://semilla.example.test/#x']) assert.equal(configuracionRecuperacion({...env,RECUPERACION_ORIGEN}),null);
 assert.equal(configuracionRecuperacion({...env,RECUPERACION_ENABLED:'false'}),null);
 assert.equal(configuracionRecuperacion({...env,RESEND_API_KEY:''}),null);
});

test('HTTP: recuperación privada, vencimiento, uso único, revocación y aislamiento',async()=>{
 process.env.JWT_SECRET='semilla-pruebas-recuperacion-credenciales-2026';
 const db=new PGlite();
 let server:ReturnType<ReturnType<typeof express>['listen']>|undefined;
 try {
  for(const nombre of ['001_esquema_inicial','002_configurar_roles_permisos','003_multi_organizacion_base','004_aislamiento_territorial','034_restricciones_permisos_usuarios_tenant','035_permisos_roles_tenant','037_perfiles_usuarios','048_recuperacion_contrasena']) {
   await db.exec((await readFile(new URL('../../database/sql/'+nombre+'.sql',import.meta.url),'utf8')).replaceAll('CREATE EXTENSION IF NOT EXISTS pgcrypto;',''));
  }
  const org=(await db.query<{id:string}>("SELECT id FROM organizaciones WHERE slug='ministerio-sal-y-luz'")).rows[0].id;
  const otra=(await db.query<{id:string}>("INSERT INTO organizaciones(nombre,slug) VALUES('Otra','otra') RETURNING id")).rows[0].id;
  const anterior='TemporalSegura123',nueva='NuevaSegura456';
  const hash=await hashPassword(anterior);
  async function usuario(email:string,orgId:string,activo=true) {
   return (await db.query<{id:string}>('INSERT INTO usuarios(email,hash_contrasena,organizacion_id,activo) VALUES($1,$2,$3,$4) RETURNING id',[email,hash,orgId,activo])).rows[0].id;
  }
  const id=await usuario('madre@example.test',org);
  await db.query('INSERT INTO perfiles_usuarios(usuario_id,organizacion_id,nombre_visible) VALUES($1,$2,$3)',[id,org,'María & Ana']);
  await usuario('inactiva@example.test',org,false);
  const otro=await usuario('otro@example.test',otra);
  const admin=await usuario('admin@example.test',org);
  await db.query("INSERT INTO roles(nombre) VALUES('SUPERADMINISTRADOR') ON CONFLICT(nombre) DO NOTHING");
  await db.query("INSERT INTO usuarios_roles(usuario_id,rol_id) SELECT $1,id FROM roles WHERE nombre='SUPERADMINISTRADOR'",[admin]);
  const query=async(sql:string,params?:unknown[])=>{const r=await db.query(sql,params);return {...r,rowCount:r.rows.length||r.affectedRows||0};};
  const pool={query,connect:async()=>({query,release(){}})} as unknown as Pool;
  const correos:{destinatario:string;asunto:string;texto:string;html?:string}[]=[];
  const auth=crearServicioAuth(pool);
  const servicio=crearServicioRecuperacion(pool,()=>({origen:'https://semilla.example.test',secreto:process.env.JWT_SECRET!}),async correo=>{correos.push(correo);return true;});
  const app=express();app.use(express.json());app.use('/auth',crearRouterAuth(crearAutenticacion(pool),crearControladoresAuth(auth,servicio)));
  server=app.listen(0);
  await new Promise<void>(resolve=>server!.once('listening',resolve));
  const base='http://127.0.0.1:'+(server.address() as AddressInfo).port+'/auth';
  const post=(ruta:string,body:object,cookie?:string)=>fetch(base+ruta,{method:'POST',headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body)});
  const meta={ipAddress:null,userAgent:null};
  const vieja=await auth.login('madre@example.test',anterior,meta);
  const ajena=await auth.login('otro@example.test',anterior,meta);
  const me=(token:string)=>fetch(base+'/me',{headers:{Authorization:'Bearer '+token}});
  const solicitar=(email:string)=>post('/recuperar-contrasena',{email});
  const reset=(token:string,contrasena=nueva)=>post('/restablecer-contrasena',{token,contrasena});
  const tokenEn=(i:number)=>correos[i].texto.match(/#recuperacion=([A-Za-z0-9_-]{43})/)![1];
  const res=await solicitar('MADRE@example.test');assert.equal(res.status,202);const mensaje=await res.json();
  for(const email of ['no-existe@example.test','inactiva@example.test','admin@example.test']) {
   const r=await solicitar(email);assert.equal(r.status,202);assert.deepEqual(await r.json(),mensaje);
  }
  assert.equal(correos.length,1);assert.equal(correos[0].destinatario,'madre@example.test');
  const token1=tokenEn(0);
  assert.match(correos[0].html!,/Hola, María &amp; Ana/);
  assert.ok(correos[0].html!.includes("https://semilla.example.test/login#recuperacion="+token1));
  const guardado=await db.query<{hash_token:string}>('SELECT hash_token FROM recuperaciones_contrasena');
  assert.equal(guardado.rows[0].hash_token.length,64);assert.notEqual(guardado.rows[0].hash_token,token1);
  await db.query("UPDATE recuperaciones_contrasena SET expira_en=NOW()-INTERVAL '1 minute'");
  assert.equal((await reset(token1)).status,400);
  await solicitar('madre@example.test');await solicitar('madre@example.test');await solicitar('madre@example.test');
  assert.equal(correos.length,3,'cuarto intento no manda correo');
  const token2=tokenEn(1),token3=tokenEn(2);
  assert.equal((await reset(token2,'corta')).status,400);
  assert.equal((await me(vieja.accessToken)).status,200);
  assert.equal((await reset(token2)).status,204);
  assert.match(correos[3].html!,/Contraseña actualizada/);
  assert.doesNotMatch(correos[3].html!,/#recuperacion=/);
  assert.equal((await reset(token2)).status,400);
  assert.equal((await reset(token3)).status,400);
  assert.equal((await me(vieja.accessToken)).status,401);
  await assert.rejects(auth.refreshSession(vieja.refreshToken,meta),/no es válida/);
  await assert.rejects(auth.login('madre@example.test',anterior,meta),/inválidas/);
  const actual=await auth.login('madre@example.test',nueva,meta);
  assert.equal(verifyAccessToken(actual.accessToken).versionCredenciales,1);
  assert.equal((await me(actual.accessToken)).status,200);
  assert.equal((await me(ajena.accessToken)).status,200);
  assert.equal((await db.query("SELECT 1 FROM bitacora_auditoria WHERE accion='RECUPERACION_CONTRASENA' AND usuario_id=$1",[id])).rows.length,1);
  await solicitar('otro@example.test');
  const tokenOtro=tokenEn(4);
  await db.query("UPDATE usuarios SET email='cambiado@example.test' WHERE id=$1",[otro]);
  assert.equal((await reset(tokenOtro)).status,400);
  assert.equal((await me(ajena.accessToken)).status,401);
 } finally {if(server) await new Promise<void>(resolve=>server!.close(()=>resolve()));await db.close();}
});
