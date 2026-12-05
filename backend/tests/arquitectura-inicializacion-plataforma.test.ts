import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {secretoDeInstalacionValido,MAX_INTENTOS,BLOQUEO_MS} from '../src/modules/plataforma/inicializacion.domain.js';
import type {ClienteInicializacion} from '../src/modules/plataforma/inicializacion.domain.js';
import {bloquearEstado,bloquearOrganizacion,guardarIntento,consumirInicializacion} from '../src/modules/plataforma/inicializacion.repository.js';
test('Plataforma: comparación de secreto y límites de inicialización',()=>{
 const secreto='secreto-ficticio-exclusivo-de-prueba-123';
 assert.equal(secretoDeInstalacionValido(secreto,secreto),true);
 assert.equal(secretoDeInstalacionValido('incorrecto',secreto),false);
 assert.equal(MAX_INTENTOS,5);
 assert.equal(BLOQUEO_MS,15*60*1000);
});
test('Plataforma: inicialización conserva bloqueos y parámetros de persistencia',async()=>{
 const llamadas:{sql:string;args:unknown[]}[]=[];
 const db={query:async(sql:string,args:unknown[]=[])=>{llamadas.push({sql,args});return {rows:[]};}} as Pick<ClienteInicializacion,'query'>;
 await bloquearEstado(db);
 await bloquearOrganizacion(db,'tenant-prueba');
 const ahora=new Date('2026-12-05T00:00:00Z');
 const hasta=new Date(ahora.getTime()+BLOQUEO_MS);
 await guardarIntento(db,5,ahora,hasta,ahora);
 await consumirInicializacion(db,'usuario-prueba');
 assert.match(llamadas[0].sql,/WHERE id = 1\s+FOR UPDATE/);
 assert.match(llamadas[1].sql,/slug = \$1 AND activo = TRUE FOR UPDATE/);
 assert.deepEqual(llamadas[1].args,['tenant-prueba']);
 assert.deepEqual(llamadas[2].args,[5,ahora,hasta,ahora]);
 assert.match(llamadas[3].sql,/consumido_en = NOW\(\)/);
 assert.deepEqual(llamadas[3].args,['usuario-prueba']);
});
test('Plataforma: routers delegan operaciones y preservan seguridad',()=>{
 const leer=(n:string)=>readFileSync(new URL('../src/modules/plataforma/'+n,import.meta.url),'utf8');
 const ruta=leer('plataforma.routes.ts'),inicio=leer('inicializacion.routes.ts'),controlador=leer('inicializacion.controller.ts');
 assert.match(ruta,/plataformaRouter.use\(authenticateAccessToken, superadminActual\)/);
 assert.doesNotMatch(ruta+inicio+controlador,/databasePool|\.query\(/);
 assert.match(controlador,/req.secure/);
 assert.match(controlador,/Retry-After/);
 assert.match(controlador,/no-store/);
});
