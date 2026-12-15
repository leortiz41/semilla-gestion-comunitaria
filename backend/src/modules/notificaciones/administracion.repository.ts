import type {Pool} from 'pg';
type DB=Pick<Pool,'query'>;
export async function resumenNotificaciones(db:DB,org:string){
 const {rows}=await db.query<{estado:string;cantidad:number}>(`SELECT estado,COUNT(*)::int AS cantidad FROM notificaciones
 WHERE organizacion_id=$1 GROUP BY estado`,[org]);
 return rows;
}
export async function listarNotificaciones(db:DB,org:string,estado:string|null,limite:number,offset:number){
 const {rows}=await db.query(`SELECT id,tipo,canal,estado,intentos,ultimo_error AS "ultimoError",
 creado_en AS "creadoEn",actualizado_en AS "actualizadoEn",enviado_en AS "enviadoEn"
 FROM notificaciones WHERE organizacion_id=$1 AND ($2::text IS NULL OR estado=$2)
 ORDER BY creado_en DESC,id DESC LIMIT $3 OFFSET $4`,[org,estado,limite+1,offset]);
 return {notificaciones:rows.slice(0,limite),hayMas:rows.length>limite};
}
