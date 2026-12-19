import type { QueryRunner } from '../auth.domain.js';

const cuenta = `SELECT u.id,u.email,p.nombre_visible,u.organizacion_id,u.version_credenciales,u.activo,
 o.activo AS organizacion_activa, EXISTS(
 SELECT 1 FROM usuarios_roles ur JOIN roles r ON r.id=ur.rol_id
 WHERE ur.usuario_id=u.id AND r.nombre='SUPERADMINISTRADOR'
 ) AS superadministrador FROM usuarios u JOIN organizaciones o ON o.id=u.organizacion_id
 LEFT JOIN perfiles_usuarios p ON p.usuario_id=u.id AND p.organizacion_id=u.organizacion_id`;

export function cuentasPorCorreo(db:QueryRunner,email:string) {
 return db.query(cuenta+` WHERE lower(u.email)=$1 ORDER BY u.id LIMIT 2 FOR UPDATE OF u`,[email]);
}
export function bloquearCuenta(db:QueryRunner,id:string) {
 return db.query(cuenta+` WHERE u.id=$1 FOR UPDATE OF u`,[id]);
}
export function registrarIntento(db:QueryRunner,clave:string) {
 return db.query(`INSERT INTO limites_recuperacion(clave,ventana_en,intentos) VALUES($1,NOW(),1)
 ON CONFLICT(clave) DO UPDATE SET
 intentos=CASE WHEN limites_recuperacion.ventana_en<=NOW()-INTERVAL '15 minutes' THEN 1 ELSE LEAST(limites_recuperacion.intentos+1,1000000) END,
 ventana_en=CASE WHEN limites_recuperacion.ventana_en<=NOW()-INTERVAL '15 minutes' THEN NOW() ELSE limites_recuperacion.ventana_en END RETURNING intentos`,[clave]);
}
export function guardarToken(db:QueryRunner,hash:string,id:string,org:string,version:number) {
 return db.query(`INSERT INTO recuperaciones_contrasena(hash_token,usuario_id,organizacion_id,version_credenciales,expira_en)
 VALUES($1,$2,$3,$4,NOW()+INTERVAL '15 minutes')`,[hash,id,org,version]);
}
export function buscarToken(db:QueryRunner,hash:string) {
 return db.query(`SELECT usuario_id FROM recuperaciones_contrasena WHERE hash_token=$1 AND consumido_en IS NULL AND expira_en>NOW()`,[hash]);
}
export function bloquearToken(db:QueryRunner,hash:string,id:string,org:string,version:number) {
 return db.query(`SELECT hash_token FROM recuperaciones_contrasena WHERE hash_token=$1 AND usuario_id=$2
 AND organizacion_id=$3 AND version_credenciales=$4 AND consumido_en IS NULL AND expira_en>NOW() FOR UPDATE`,[hash,id,org,version]);
}
export function consumirTokens(db:QueryRunner,id:string) {
 return db.query(`UPDATE recuperaciones_contrasena SET consumido_en=NOW() WHERE usuario_id=$1 AND consumido_en IS NULL`,[id]);
}
export function auditarRecuperacion(db:QueryRunner,id:string) {
 return db.query(`INSERT INTO bitacora_auditoria(usuario_id,accion,nombre_entidad,entidad_id)
 VALUES($1,'RECUPERACION_CONTRASENA','usuarios',$1)`,[id]);
}
export async function depurar(db:QueryRunner) {
 await db.query(`DELETE FROM recuperaciones_contrasena WHERE expira_en<NOW()-INTERVAL '1 day'`);
 await db.query(`DELETE FROM limites_recuperacion WHERE ventana_en<NOW()-INTERVAL '1 day'`);
}
