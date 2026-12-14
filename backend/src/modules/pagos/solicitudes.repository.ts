import type { PoolClient } from 'pg';

export function bloquearProyectoSolicitud(db: PoolClient, proyectoId: string, organizacionId: string) {
 return db.query(`SELECT p.id FROM proyectos p JOIN comunidades c ON c.id=p.comunidad_id
 WHERE p.id=$1 AND c.organizacion_id=$2 AND p.estado NOT IN ('CANCELADO','FINALIZADO') FOR UPDATE OF p`,[proyectoId,organizacionId]);
}
export function consultarDestinatario(db: PoolClient, tipo: string, id: string, proyectoId: string, organizacionId: string) {
 return tipo==='PROVEEDOR'
 ? db.query(`SELECT id FROM proveedores WHERE id=$1 AND organizacion_id=$2 AND activo`,[id,organizacionId])
 : db.query(`SELECT id FROM personal_contratado WHERE id=$1 AND proyecto_id=$2 AND estado='ACTIVO'`,[id,proyectoId]);
}
export async function insertarSolicitud(db: PoolClient, datos: {proyectoId:string;destinatarioTipo:string;destinatarioId:string;concepto:string;monto:number}, usuarioId:string) {
 const {rows}=await db.query(`INSERT INTO solicitudes_pago
 (proyecto_id,proveedor_id,personal_contratado_id,concepto,valor_solicitado,solicitado_por_usuario_id)
 VALUES($1,$2,$3,$4,$5,$6) RETURNING id`,[datos.proyectoId,datos.destinatarioTipo==='PROVEEDOR'?datos.destinatarioId:null,datos.destinatarioTipo==='PERSONAL'?datos.destinatarioId:null,datos.concepto.trim(),datos.monto,usuarioId]);
 return rows[0].id as string;
}
export async function bloquearSolicitudRevision(db: PoolClient,id:string,organizacionId:string) {
 const {rows}=await db.query(`SELECT sp.id,sp.estado,sp.solicitado_por_usuario_id AS autor,
 sp.valor_solicitado::float8 AS monto,p.id AS proyecto_id,p.presupuesto_asignado::float8 AS presupuesto
 FROM solicitudes_pago sp JOIN proyectos p ON p.id=sp.proyecto_id
 JOIN comunidades c ON c.id=p.comunidad_id AND c.organizacion_id=$2
 WHERE sp.id=$1 FOR UPDATE OF sp,p`,[id,organizacionId]);
 return rows[0] as {estado:string;autor:string|null;monto:number;proyecto_id:string;presupuesto:number}|undefined;
}
export async function consultarCompromisos(db:PoolClient,proyectoId:string) {
 const {rows}=await db.query(`SELECT COALESCE(SUM(valor_solicitado),0)::float8 AS total
 FROM solicitudes_pago WHERE proyecto_id=$1 AND estado IN ('APROBADA','PAGADA')`,[proyectoId]);
 return rows[0].total as number;
}
export function actualizarRevision(db:PoolClient,id:string,estado:string,usuarioId:string,motivo:string) {
 return db.query(`UPDATE solicitudes_pago SET estado=$2::varchar, revisado_por_usuario_id=$3,
 revisado_en=NOW(),fecha_confirmacion=CASE WHEN $2::varchar='APROBADA' THEN CURRENT_DATE ELSE NULL END,
 motivo_revision=NULLIF($4,''),actualizado_en=NOW() WHERE id=$1`,[id,estado,usuarioId,motivo]);
}
export function auditarSolicitud(db:PoolClient,usuarioId:string,accion:string,id:string,detalle:object) {
 return db.query(`INSERT INTO bitacora_auditoria(usuario_id,accion,nombre_entidad,entidad_id,valores_nuevos)
 VALUES($1,$2,'solicitudes_pago',$3,$4::jsonb)`,[usuarioId,accion,id,JSON.stringify(detalle)]);
}

export async function consultarCorreoSolicitante(db:PoolClient,usuarioId:string,organizacionId:string) {
 const {rows}=await db.query<{email:string}>(
  'SELECT email FROM usuarios WHERE id=$1 AND organizacion_id=$2 AND activo', [usuarioId,organizacionId]);
 return rows[0]?.email ?? null;
}
