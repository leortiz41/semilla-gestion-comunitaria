import type { PoolClient } from 'pg';
type Solicitud={id:string;estado:string;monto:number};
export async function bloquearSolicitud(db:PoolClient,id:string,org:string){
 const {rows}=await db.query(`SELECT sp.id,sp.estado,sp.valor_solicitado::float8 AS monto
 FROM solicitudes_pago sp JOIN proyectos p ON p.id=sp.proyecto_id JOIN comunidades c ON c.id=p.comunidad_id AND c.organizacion_id=$2
 WHERE sp.id=$1 FOR UPDATE OF sp`,[id,org]);return rows[0] as Solicitud|undefined;
}
export async function totalAbonos(db:PoolClient,id:string,confirmados:boolean){
 const {rows}=await db.query(`SELECT COALESCE(SUM(monto),0)::float8 AS total FROM pagos WHERE solicitud_pago_id=$1 AND ${confirmados?"estado_pago='CONFIRMADO'":"estado_pago<>'ANULADO'"}`,[id]);return rows[0].total as number;
}
export async function insertarAbono(db:PoolClient,id:string,d:{monto:number;metodo:string;referencia:string},usuario:string){
 const {rows}=await db.query(`INSERT INTO pagos(solicitud_pago_id,tipo_pago,monto,metodo_pago,referencia,registrado_por_usuario_id)
 VALUES($1,'ABONO',$2,$3,NULLIF($4,''),$5) RETURNING id`,[id,d.monto,d.metodo,d.referencia,usuario]);return rows[0].id as string;
}
export async function buscarSolicitudAbono(db:PoolClient,id:string,org:string){
 const {rows}=await db.query(`SELECT sp.id AS solicitud_id FROM pagos pa JOIN solicitudes_pago sp ON sp.id=pa.solicitud_pago_id JOIN proyectos p ON p.id=sp.proyecto_id JOIN comunidades c ON c.id=p.comunidad_id WHERE pa.id=$1 AND c.organizacion_id=$2`,[id,org]);return rows[0]?.solicitud_id as string|undefined;
}
export async function bloquearAbono(db:PoolClient,id:string,solicitudId:string){
 const {rows}=await db.query(`SELECT id,estado_pago,monto::float8 AS monto,registrado_por_usuario_id AS autor,metodo_pago AS metodo FROM pagos WHERE id=$1 AND solicitud_pago_id=$2 FOR UPDATE`,[id,solicitudId]);return rows[0] as {id:string;estado_pago:string;monto:number;autor:string|null;metodo:string|null}|undefined;
}
export function confirmarAbono(db:PoolClient,id:string,usuario:string,d:import('./confirmacion-pago.domain.js').DatosEntrega,auto:boolean){return db.query(`UPDATE pagos SET estado_pago='CONFIRMADO',confirmado_por_usuario_id=$2,confirmado_en=NOW(),actualizado_en=NOW(),fecha_entrega=$3,receptor_entrega=$4,observaciones_entrega=$5,autoconfirmado=$6 WHERE id=$1`,[id,usuario,d.fechaEntrega,d.receptor.trim(),d.observaciones.trim(),auto]);}
export function cerrarSolicitud(db:PoolClient,id:string){return db.query(`UPDATE solicitudes_pago SET estado='PAGADA',actualizado_en=NOW() WHERE id=$1`,[id]);}
export function auditarAbono(db:PoolClient,usuario:string,accion:string,id:string,detalle:object){return db.query(`INSERT INTO bitacora_auditoria(usuario_id,accion,nombre_entidad,entidad_id,valores_nuevos) VALUES($1,$2,'pagos',$3,$4::jsonb)`,[usuario,accion,id,JSON.stringify(detalle)]);}

export async function documentosConfirmacion(db:PoolClient,id:string){const {rows}=await db.query('SELECT id,tipo,clave_r2 AS clave,tipo_mime AS mime FROM evidencias_desembolso WHERE pago_id=$1 ORDER BY creado_en,id',[id]);return rows as {id:string;tipo:string;clave:string;mime:string}[];}
