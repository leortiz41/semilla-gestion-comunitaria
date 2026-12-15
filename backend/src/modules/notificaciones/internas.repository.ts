import type {Pool} from 'pg';
type DB=Pick<Pool,'query'>;
export async function registrarRevisionPago(db:DB,org:string,usuario:string,id:string,estado:'APROBADA'|'RECHAZADA'){
 const tipo=estado==='APROBADA'?'PAGO_APROBADO':'PAGO_RECHAZADO';
 const titulo=estado==='APROBADA'?'Solicitud de pago aprobada':'Solicitud de pago rechazada';
 const {rowCount}=await db.query(`INSERT INTO notificaciones_internas(organizacion_id,usuario_id,tipo,titulo,mensaje,referencia_id,clave_idempotencia)
 SELECT organizacion_id,id,$4::varchar,$5::varchar,$6::text,$3::uuid,$7::varchar FROM usuarios
 WHERE organizacion_id=$1 AND id=$2 AND activo
 ON CONFLICT(organizacion_id,usuario_id,clave_idempotencia) DO NOTHING`,[org,usuario,id,tipo,titulo,titulo+'. Consulta el módulo de Pagos.',tipo+':'+id]);
 return rowCount??0;
}
export async function bandejaInterna(db:DB,org:string,usuario:string){
 const [lista,total]=await Promise.all([
 db.query(`SELECT id,tipo,titulo,mensaje,referencia_id AS "referenciaId",creado_en AS "creadoEn",leido_en AS "leidoEn"
 FROM notificaciones_internas WHERE organizacion_id=$1 AND usuario_id=$2 ORDER BY creado_en DESC,id DESC LIMIT 30`,[org,usuario]),
 db.query<{cantidad:number}>(`SELECT COUNT(*)::int AS cantidad FROM notificaciones_internas WHERE organizacion_id=$1 AND usuario_id=$2 AND leido_en IS NULL`,[org,usuario])
 ]);
 return {notificaciones:lista.rows,noLeidas:total.rows[0]?.cantidad??0};
}
export async function marcarInterna(db:DB,org:string,usuario:string,id:string|null){
 const {rowCount}=await db.query(`UPDATE notificaciones_internas SET leido_en=COALESCE(leido_en,NOW())
 WHERE organizacion_id=$1 AND usuario_id=$2 AND ($3::uuid IS NULL OR id=$3) AND leido_en IS NULL`,[org,usuario,id]);
 return rowCount??0;
}
