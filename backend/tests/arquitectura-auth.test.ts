import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import express from 'express';
import {createServer} from 'node:http';
import type {AddressInfo} from 'node:net';
import {authRouter} from '../src/modules/auth/auth.routes.js';
import {buscarUsuarioPorEmail,permisosUsuario,bloquearSesion,insertarToken,revocarToken,revocarSesiones,actualizarContrasena} from '../src/modules/auth/auth.repository.js';
test('Auth: consultas de identidad y permisos conservan restricciones',async()=>{
 const llamadas:{sql:string;args:unknown[]}[]=[];
 const db={query:async(sql:string,args:unknown[])=>{llamadas.push({sql,args});return {rows:[]};}};
 await buscarUsuarioPorEmail(db,' usuario@example.com ');
 await permisosUsuario(db,'u');
 await bloquearSesion(db,'hash-de-prueba');
 assert.deepEqual(llamadas.map(x=>x.args),[['usuario@example.com'],['u'],['hash-de-prueba']]);
 assert.match(llamadas[0].sql,/o.activo = TRUE/);
 assert.match(llamadas[1].sql,/organizaciones_roles_permisos_restringidos/);
 assert.match(llamadas[1].sql,/usuarios_permisos_restringidos/);
 assert.match(llamadas[2].sql,/t.revocado_en IS NULL/);
 assert.match(llamadas[2].sql,/t.expira_en > NOW\(\)/);
 assert.match(llamadas[2].sql,/u.activo = TRUE/);
 assert.match(llamadas[2].sql,/FOR UPDATE OF t, u/);
});
test('Auth: persistencia de hash y revocación de sesiones',async()=>{
 const llamadas:{sql:string;args:unknown[]}[]=[];
 const db={query:async(sql:string,args:unknown[])=>{llamadas.push({sql,args});return {rows:[]};}};
 const fecha=new Date('2027-01-01T00:00:00Z');
 await insertarToken(db,'u','hash',fecha,null,null);
 await revocarToken(db,'t');
 await revocarSesiones(db,'u');
 await actualizarContrasena(db,'nuevo-hash','u');
 assert.deepEqual(llamadas[0].args,['u','hash',fecha,null,null]);
 assert.match(llamadas[1].sql,/revocado_en = NOW\(\)/);
 assert.match(llamadas[2].sql,/WHERE usuario_id = \$1/);
 assert.match(llamadas[3].sql,/debe_cambiar_contrasena = FALSE/);
});
test('Auth: rutas y controladores delegan SQL y conservan protección HTTP',()=>{
 const leer=(n:string)=>readFileSync(new URL('../src/modules/auth/'+n,import.meta.url),'utf8');
 const rutas=leer('auth.routes.ts'),controlador=leer('auth.controller.ts'),servicio=leer('auth.service.ts');
 assert.doesNotMatch(rutas+controlador,/databasePool|\.query\(/);
 assert.match(rutas,/autenticacion:RequestHandler\s*=\s*authenticateAccessToken/);
 assert.match(rutas,/authRouter.get\('\/me',autenticacion,/);
 assert.match(rutas,/authRouter.post\('\/cambiar-contrasena',autenticacion,/);
 assert.match(rutas,/export const authRouter=crearRouterAuth\(\)/);
 assert.match(controlador,/httpOnly: true/);
 assert.match(controlador,/secure: isProduction\(\)/);
 assert.match(servicio,/const tokenHash = hashRefreshToken\(refreshToken\)/);
 assert.match(servicio,/client.query\('ROLLBACK'\)/);
});

test('Auth: router predeterminado rechaza rutas protegidas sin credenciales',async()=>{
 const app=express();app.use(express.json());app.use('/auth',authRouter);
 const servidor=createServer(app);
 try{
  await new Promise<void>((resolve,reject)=>{servidor.once('error',reject);servidor.listen(0,'127.0.0.1',resolve);});
  const base='http://127.0.0.1:'+(servidor.address() as AddressInfo).port+'/auth';
  const consulta=await fetch(base+'/me');assert.equal(consulta.status,401);await consulta.text();
  const cambio=await fetch(base+'/cambiar-contrasena',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});assert.equal(cambio.status,401);await cambio.text();
 }finally{await new Promise<void>(resolve=>servidor.close(()=>resolve()));}
});
