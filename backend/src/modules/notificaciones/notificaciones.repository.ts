import type {PoolClient} from 'pg';

export async function encolarPagoAprobado(db:Pick<PoolClient,'query'>,organizacionId:string,usuarioId:string,solicitudId:string){
 const {rowCount}=await db.query(`INSERT INTO notificaciones
 (organizacion_id,usuario_id,tipo,canal,asunto,mensaje,clave_idempotencia,referencia_id)
 SELECT u.organizacion_id,u.id,'PAGO_APROBADO',p.canal,
 'SEMILLA - Solicitud de pago aprobada',
 'Tu solicitud de pago fue aprobada. Ingresa a SEMILLA para consultar el estado.',
 'PAGO_APROBADO:' || $3::uuid::text || ':' || u.id::text,$3::uuid
 FROM usuarios u
 JOIN organizaciones o ON o.id=u.organizacion_id AND o.activo
 JOIN preferencias_notificaciones p ON p.usuario_id=u.id AND p.organizacion_id=u.organizacion_id
 JOIN vinculaciones_telegram v ON v.usuario_id=u.id AND v.organizacion_id=u.organizacion_id
 WHERE u.organizacion_id=$1 AND u.id=$2 AND u.activo
 AND p.habilitado AND p.canal='TELEGRAM' AND v.chat_id IS NOT NULL
 ON CONFLICT (organizacion_id,canal,clave_idempotencia) DO NOTHING`,[organizacionId,usuarioId,solicitudId]);
 return rowCount??0;
}

export type TrabajoTelegram={id:string;lease_token:string;intentos:number;mensaje:string};
type Conexion=Pick<PoolClient,'query'>;

// Los leases vencidos tienen resultado incierto: no reenviar automáticamente.
export async function recuperarLeasesVencidos(db:Conexion){
 await db.query(`UPDATE notificaciones SET estado='FALLIDA',ultimo_error='RESULTADO_INCIERTO_LEASE',
 lease_token=NULL,lease_expira_en=NULL,actualizado_en=NOW()
 WHERE canal='TELEGRAM' AND estado='PROCESANDO' AND lease_expira_en<=NOW()`);
}

export async function reclamarTelegram(db:Conexion):Promise<TrabajoTelegram|null>{
 const {rows}=await db.query<TrabajoTelegram>(`WITH candidato AS (
 SELECT id FROM notificaciones WHERE canal='TELEGRAM' AND estado='PENDIENTE'
 AND intentos<5 AND proximo_intento_en<=NOW()
 ORDER BY proximo_intento_en,id LIMIT 1 FOR UPDATE SKIP LOCKED
 ) UPDATE notificaciones n SET estado='PROCESANDO',intentos=n.intentos+1,
 lease_token=gen_random_uuid(),lease_expira_en=NOW()+INTERVAL '60 seconds',actualizado_en=NOW()
 FROM candidato c WHERE n.id=c.id
 RETURNING n.id,n.lease_token,n.intentos,n.mensaje`);
 return rows[0]??null;
}

export async function destinatarioTelegram(db:Conexion,t:TrabajoTelegram):Promise<string|null>{
 const {rows}=await db.query<{chat_id:string}>(`SELECT v.chat_id::text AS chat_id FROM notificaciones n
 JOIN usuarios u ON u.id=n.usuario_id AND u.organizacion_id=n.organizacion_id
 JOIN organizaciones o ON o.id=n.organizacion_id AND o.activo
 JOIN preferencias_notificaciones p ON p.usuario_id=u.id AND p.organizacion_id=u.organizacion_id AND p.canal='TELEGRAM'
 JOIN vinculaciones_telegram v ON v.usuario_id=u.id AND v.organizacion_id=u.organizacion_id
 WHERE n.id=$1 AND n.lease_token=$2 AND n.estado='PROCESANDO' AND n.lease_expira_en>NOW()
 AND u.activo AND p.habilitado AND v.chat_id IS NOT NULL`,[t.id,t.lease_token]);
 return rows[0]?.chat_id??null;
}

export type CierreTelegram={estado:'ENVIADA';proveedorId:string}|{estado:'PENDIENTE';error:string;segundos:number}|{estado:'FALLIDA'|'CANCELADA';error:string};
export async function cerrarTelegram(db:Conexion,t:TrabajoTelegram,c:CierreTelegram){
 const {rowCount}=await db.query(`UPDATE notificaciones SET estado=$3,
 proveedor_mensaje_id=$4,ultimo_error=$5,
 enviado_en=CASE WHEN $3='ENVIADA' THEN NOW() ELSE NULL END,
 proximo_intento_en=NOW()+($6::int*INTERVAL '1 second'),
 lease_token=NULL,lease_expira_en=NULL,actualizado_en=NOW()
 WHERE id=$1 AND lease_token=$2 AND estado='PROCESANDO' AND lease_expira_en>NOW()`,
 [t.id,t.lease_token,c.estado,c.estado==='ENVIADA'?c.proveedorId:null,c.estado==='ENVIADA'?null:c.error,c.estado==='PENDIENTE'?c.segundos:0]);
 return rowCount===1;
}
