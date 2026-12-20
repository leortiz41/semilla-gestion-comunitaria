import {PGlite} from '@electric-sql/pglite';
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto';
import {readFileSync,readdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const path=new URL('../../database/sql/',import.meta.url);
const seeds=new URL('../../database/seeds/demo/',import.meta.url);
const db=await PGlite.create({extensions:{pgcrypto}});
for(const f of readdirSync(path).filter(x=>x.endsWith('.sql')).sort()){
 try { await db.exec(readFileSync(new URL(f,path),'utf8')); } catch(e){ console.log('MIGRATION ERROR',f,e.message);throw e; }
}
console.log('Migraciones completas');
await db.exec(`INSERT INTO organizaciones(nombre,slug) VALUES ('Demo Organizacion','demo-organizacion'),('Otro tenant','otro');
INSERT INTO usuarios(email,hash_contrasena,organizacion_id) SELECT 'campo@example.invalid','test-only',id FROM organizaciones WHERE slug='demo-organizacion';
INSERT INTO usuarios_roles(usuario_id,rol_id) SELECT u.id,r.id FROM usuarios u CROSS JOIN roles r WHERE u.email='campo@example.invalid' AND r.nombre='CAMPO';
INSERT INTO zonas(nombre,organizacion_id) SELECT 'No tocar',id FROM organizaciones WHERE slug='otro';`);
const files=readdirSync(seeds).filter(x=>x.endsWith('.sql')).sort();
async function run(f){try {await db.exec(readFileSync(new URL(f,seeds),'utf8'));console.log('OK',f);}catch(e){console.log('Rechazo SQL:',f,e.message);await db.exec('ROLLBACK');throw e;}}
await assert.rejects(run(files[1]),/Ejecuta primero/);
await db.exec("UPDATE grados_estudio SET activo=false WHERE nombre='Primer grado'");
await assert.rejects(run(files[0]),/Falta el catálogo/);
assert.equal((await db.query("SELECT count(*) n FROM familias")).rows[0].n,0);
assert.equal((await db.query("SELECT count(*) n FROM zonas")).rows[0].n,1);
await db.exec("UPDATE grados_estudio SET activo=true WHERE nombre='Primer grado'");
for(const f of files) await run(f);
const tables=['zonas','comunidades','familias','personas','miembros_familia','proyectos','donantes','brigadas_donantes','actividades_programadas','perfiles_familia','asignaciones_familias_brigadas','proveedores','personal_contratado','avances_proyecto','solicitudes_pago','pagos','evidencias','evidencias_desembolso','notificaciones_internas'];
const counts=async()=>Object.fromEntries(await Promise.all(tables.map(async t=>[t,Number((await db.query('SELECT count(*) AS n FROM '+t)).rows[0].n)])));
const first=await counts(); console.log('RESULTADOS',first);
for(const t of ['zonas','comunidades','familias','personas','proyectos','donantes','brigadas_donantes','actividades_programadas','proveedores','personal_contratado','avances_proyecto','solicitudes_pago']) {
 const {rows}=await db.query('SELECT id::text FROM '+t);
 for(const {id} of rows) assert.match(id,/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
}
assert.deepEqual(Object.values(first),[3,2,3,11,9,2,2,2,6,3,3,2,2,2,4,0,0,0,0]);
await db.exec("UPDATE proyectos SET nombre='Edición conservada' WHERE nombre LIKE 'DEMO | Viviendas%'");
for(const f of files) await run(f);
assert.deepEqual(await counts(),first);
assert.equal((await db.query("SELECT count(*) n FROM proyectos WHERE nombre='Edición conservada'")).rows[0].n,1);
assert.equal((await db.query("SELECT count(*) n FROM zonas z JOIN organizaciones o ON o.id=z.organizacion_id WHERE o.slug='otro' AND z.nombre='No tocar'")).rows[0].n,1);
assert.equal((await db.query("SELECT count(*) n FROM solicitudes_pago WHERE estado='SOLICITADA'")).rows[0].n,4);
await db.exec("UPDATE organizaciones SET nombre='Otra organización' WHERE slug='demo-organizacion'");
await assert.rejects(run(files[0]),/No existe una Demo/);
console.log('OK: recarga idempotente, aislamiento, guardia de tenant, orden y solicitudes pendientes');
await db.close();
