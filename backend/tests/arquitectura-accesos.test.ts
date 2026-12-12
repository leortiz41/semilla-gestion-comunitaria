import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import type {Pool} from 'pg';
import {listaPermisosValida,rolRestringible} from '../src/modules/usuarios/accesos.domain.js';
import {bloquearUsuario,bloquearCuenta,permisosBaseUsuario,contarOtrosAdministradores,revocarTokens,eliminarRestriccionesUsuario,eliminarRestriccionesRol} from '../src/modules/usuarios/accesos.repository.js';
test('Accesos: valida listas de permisos y protege perfiles administrativos',()=>{
 assert.equal(listaPermisosValida([]),true);
 assert.equal(listaPermisosValida(['pagos.ver']),true);
 assert.equal(listaPermisosValida(['pagos.ver','pagos.ver']),false);
 assert.equal(listaPermisosValida([123]),false);
 assert.equal(listaPermisosValida(['x'.repeat(101)]),false);
 assert.equal(listaPermisosValida(Array.from({length:251},(_,i)=>String(i))),false);
 for(const rol of ['COORDINADOR','CAMPO','FINANZAS','DONANTE'])assert.equal(rolRestringible(rol),true);
 for(const rol of ['ADMINISTRADOR','SUPERADMINISTRADOR','INVALIDO'])assert.equal(rolRestringible(rol),false);
});
test('Accesos: consultas críticas conservan alcance organizacional y bloqueos',async()=>{
 const llamadas:{sql:string;args:unknown[]}[]=[];
 const db={query:async(sql:string,args:unknown[])=>{llamadas.push({sql,args});return {rows:[],rowCount:0};}} as unknown as Pick<Pool,'query'>;
 await bloquearUsuario(db,['u','org']);
 await bloquearCuenta(db,['u','org']);
 await permisosBaseUsuario(db,['u','org']);
 await contarOtrosAdministradores(db,['org','u']);
 await revocarTokens(db,['u']);
 await eliminarRestriccionesUsuario(db,['u','org']);
 await eliminarRestriccionesRol(db,['org','r']);
 assert.match(llamadas[0].sql,/organizacion_id=\$2 AND activo FOR UPDATE/);
 assert.match(llamadas[1].sql,/organizacion_id=\$2 FOR UPDATE/);
 assert.match(llamadas[2].sql,/bloq.organizacion_id=\$2/);
 assert.match(llamadas[3].sql,/u.organizacion_id=\$1 AND u.activo/);
 assert.match(llamadas[4].sql,/revocado_en=COALESCE/);
 assert.match(llamadas[5].sql,/usuario_id=\$1 AND organizacion_id=\$2/);
 assert.match(llamadas[6].sql,/organizacion_id=\$1 AND rol_id=\$2/);
});
test('Accesos: router exige rol administrador y permiso de gestión',()=>{
 const ruta=readFileSync(new URL('../src/modules/usuarios/accesos.routes.ts',import.meta.url),'utf8');
 const controlador=readFileSync(new URL('../src/modules/usuarios/accesos.controller.ts',import.meta.url),'utf8');
 assert.match(ruta,/requireRole\('ADMINISTRADOR'\)/);
 assert.match(ruta,/requirePermission\('usuarios.gestionar'\)/);
 assert.doesNotMatch(ruta+controlador,/databasePool|\.query\(/);
});

test('ADR-006 Accesos: servicio sin infraestructura rechaza indisponibilidad',async()=>{
 const {crearServicioAccesos,ErrorAcceso}=await import('../src/modules/usuarios/accesos.service.js');
 const servicio=crearServicioAccesos(null);
 await assert.rejects(servicio.configuracion('org','actor'),e=>e instanceof ErrorAcceso&&e.status===503);
 const fuente=readFileSync(new URL('../src/modules/usuarios/accesos.service.ts',import.meta.url),'utf8');
 assert.doesNotMatch(fuente,/databasePool|config\/database|\.repository\.js|['"]pg['"]|\.query\(/);
});

test('ADR-006 Accesos: composición conserva rechazo de administrador no autorizado y rollback',async()=>{
 const {componerServicioAccesos}=await import('../src/modules/usuarios/accesos.composition.js');
 const {ErrorAcceso}=await import('../src/modules/usuarios/accesos.service.js');
 const llamadas:{sql:string;args?:unknown[]}[]=[];
 let liberaciones=0;
 const db={connect:async()=>({
  query:async(sql:string,args?:unknown[])=>{
   llamadas.push({sql,args});
   const rows=sql.includes('FROM organizaciones')?[{id:'org'}]:[];
   return {rows,rowCount:rows.length};
  },
  release:()=>{liberaciones++;},
 })} as unknown as Pool;
 await assert.rejects(componerServicioAccesos(db).estadoCuenta('org','actor','usuario',false),e=>e instanceof ErrorAcceso&&e.status===403);
 assert.equal(llamadas[0].sql,'BEGIN');
 assert.deepEqual(llamadas[1].args,['org']);
 assert.deepEqual(llamadas[2].args,['actor','org']);
 assert.equal(llamadas.at(-1)?.sql,'ROLLBACK');
 assert.equal(llamadas.some(c=>/^\s*(INSERT|UPDATE|DELETE)\b/i.test(c.sql)),false);
 assert.equal(liberaciones,1);
});
