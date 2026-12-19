import type {Pool} from 'pg';
type DB=Pick<Pool,'query'>;
export async function estadoVinculacion(db:DB,usuario:string,org:string){
 const {rows}=await db.query(`SELECT EXISTS(SELECT 1 FROM vinculaciones_telegram WHERE usuario_id=$1 AND organizacion_id=$2 AND chat_id IS NOT NULL) AS vinculado,
 EXISTS(SELECT 1 FROM vinculaciones_telegram WHERE usuario_id=$1 AND organizacion_id=$2 AND confirmacion_expira_en>NOW()) AS "confirmacionPendiente",
 EXISTS(SELECT 1 FROM preferencias_notificaciones WHERE usuario_id=$1 AND organizacion_id=$2 AND canal='TELEGRAM' AND habilitado) AS habilitado`,[usuario,org]);
 return rows[0];
}
export async function guardarCodigo(db:DB,usuario:string,org:string,hash:string){
 const {rowCount}=await db.query(`INSERT INTO vinculaciones_telegram(usuario_id,organizacion_id,codigo_hash,codigo_expira_en)
 SELECT id,organizacion_id,$3,NOW()+INTERVAL '10 minutes' FROM usuarios WHERE id=$1 AND organizacion_id=$2 AND activo
 ON CONFLICT(usuario_id,organizacion_id) DO UPDATE SET codigo_hash=EXCLUDED.codigo_hash,codigo_expira_en=EXCLUDED.codigo_expira_en,chat_pendiente=NULL,confirmacion_hash=NULL,confirmacion_expira_en=NULL
 WHERE vinculaciones_telegram.chat_id IS NULL`,[usuario,org,hash]);
 return rowCount===1;
}
export async function consumirCodigo(db:DB,hash:string,chat:string,confirmacionHash:string){
 const {rowCount}=await db.query(`UPDATE vinculaciones_telegram v SET chat_pendiente=$2::bigint,confirmacion_hash=$3,confirmacion_expira_en=NOW()+INTERVAL '5 minutes',codigo_hash=NULL,codigo_expira_en=NULL
 FROM usuarios u JOIN organizaciones o ON o.id=u.organizacion_id
 WHERE v.usuario_id=u.id AND v.organizacion_id=u.organizacion_id AND u.activo AND o.activo
 AND v.codigo_hash=$1 AND v.codigo_expira_en>NOW() AND v.chat_id IS NULL`,[hash,chat,confirmacionHash]);
 return rowCount===1;
}
export async function cambiarPreferencia(db:DB,usuario:string,org:string,habilitado:boolean){
 const {rowCount}=await db.query(`INSERT INTO preferencias_notificaciones(usuario_id,organizacion_id,canal,habilitado)
 SELECT u.id,u.organizacion_id,'TELEGRAM',$3 FROM usuarios u
 WHERE u.id=$1 AND u.organizacion_id=$2 AND u.activo AND (NOT $3::boolean OR EXISTS(
 SELECT 1 FROM vinculaciones_telegram v WHERE v.usuario_id=u.id AND v.organizacion_id=u.organizacion_id AND v.chat_id IS NOT NULL))
 ON CONFLICT(usuario_id,organizacion_id,canal) DO UPDATE SET habilitado=EXCLUDED.habilitado,actualizado_en=NOW()`,[usuario,org,habilitado]);
 return rowCount===1;
}
export async function desvincular(db:Pool,usuario:string,org:string){
 const c=await db.connect();
 try{
 await c.query('BEGIN');
 await c.query('UPDATE vinculaciones_telegram SET chat_id=NULL,vinculado_en=NULL,codigo_hash=NULL,codigo_expira_en=NULL,chat_pendiente=NULL,confirmacion_hash=NULL,confirmacion_expira_en=NULL WHERE usuario_id=$1 AND organizacion_id=$2',[usuario,org]);
 await cambiarPreferencia(c,usuario,org,false);
 await c.query("UPDATE notificaciones SET estado='CANCELADA',ultimo_error='DESVINCULADA',actualizado_en=NOW() WHERE usuario_id=$1 AND organizacion_id=$2 AND canal='TELEGRAM' AND estado='PENDIENTE'",[usuario,org]);
 await c.query('COMMIT');
 }catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}
}

export async function confirmarVinculacion(db:DB,usuario:string,org:string,hash:string){
 const {rowCount}=await db.query(`UPDATE vinculaciones_telegram v SET chat_id=chat_pendiente,vinculado_en=NOW(),
 chat_pendiente=NULL,confirmacion_hash=NULL,confirmacion_expira_en=NULL
 FROM usuarios u JOIN organizaciones o ON o.id=u.organizacion_id
 WHERE v.usuario_id=$1 AND v.organizacion_id=$2 AND u.id=v.usuario_id AND u.organizacion_id=v.organizacion_id
 AND u.activo AND o.activo AND v.chat_id IS NULL AND v.confirmacion_hash=$3 AND v.confirmacion_expira_en>NOW()`,[usuario,org,hash]);
 return rowCount===1;
}
