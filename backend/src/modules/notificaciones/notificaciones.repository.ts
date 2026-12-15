import type {PoolClient} from 'pg';

export async function encolarPagoAprobado(db:Pick<PoolClient,'query'>,organizacionId:string,usuarioId:string,solicitudId:string){
 const {rowCount}=await db.query(`INSERT INTO notificaciones
 (organizacion_id,usuario_id,tipo,canal,asunto,mensaje,clave_idempotencia,referencia_id)
 SELECT u.organizacion_id,u.id,'PAGO_APROBADO',p.canal,
 'SEMILLA - Solicitud de pago aprobada',
 'Tu solicitud de pago fue aprobada. Ingresa a SEMILLA para consultar el estado.',
 'PAGO_APROBADO:' || $3::uuid::text || ':' || u.id::text,$3::uuid
 FROM usuarios u
 JOIN preferencias_notificaciones p ON p.usuario_id=u.id AND p.organizacion_id=u.organizacion_id
 JOIN vinculaciones_telegram v ON v.usuario_id=u.id AND v.organizacion_id=u.organizacion_id
 WHERE u.organizacion_id=$1 AND u.id=$2 AND u.activo
 AND p.habilitado AND p.canal='TELEGRAM' AND v.chat_id IS NOT NULL
 ON CONFLICT (organizacion_id,canal,clave_idempotencia) DO NOTHING`,[organizacionId,usuarioId,solicitudId]);
 return rowCount??0;
}
