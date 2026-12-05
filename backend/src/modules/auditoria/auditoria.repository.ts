import type { Pool } from 'pg';
const join='FROM bitacora_auditoria b JOIN usuarios u ON u.id=b.usuario_id';
const columnas=`b.id,b.accion,b.nombre_entidad AS entidad,b.entidad_id AS "entidadId",
 b.creado_en AS fecha,u.email AS usuario,b.usuario_id AS "usuarioId",
 b.valores_anteriores AS antes,b.valores_nuevos AS despues`;

type Filtros={condiciones:string;args:unknown[]};
export async function consultarResumen(db:Pick<Pool,'query'>,organizacionId:string,{condiciones,args}:Filtros){
 const valores=[organizacionId,...args];
 const [totales,acciones,entidades,usuarios]=await Promise.all([
 db.query(`SELECT COUNT(*)::int AS total,COUNT(*) FILTER(WHERE b.creado_en >= CURRENT_DATE)::int AS hoy,COUNT(*) FILTER(WHERE b.creado_en >= NOW()-interval '7 days')::int AS semana,COUNT(DISTINCT b.usuario_id)::int AS actores ${join} WHERE ${condiciones}`,valores),
 db.query(`SELECT b.accion,COUNT(*)::int AS total ${join} WHERE ${condiciones} GROUP BY b.accion ORDER BY total DESC,b.accion LIMIT 30`,valores),
 db.query(`SELECT b.nombre_entidad AS entidad,COUNT(*)::int AS total ${join} WHERE ${condiciones} GROUP BY b.nombre_entidad ORDER BY total DESC,b.nombre_entidad LIMIT 30`,valores),
 db.query(`SELECT DISTINCT u.id,u.email ${join} WHERE ${condiciones} ORDER BY u.email LIMIT 300`,valores)]);
 return {totales:totales.rows[0],acciones:acciones.rows,entidades:entidades.rows,usuarios:usuarios.rows};
}
export async function consultarEventos(db:Pick<Pool,'query'>,organizacionId:string,{condiciones,args}:Filtros,pagina:number,tamano:number){
 const [conteo,registros]=await Promise.all([
 db.query(`SELECT COUNT(*)::int AS total ${join} WHERE ${condiciones}`,[organizacionId,...args]),
 db.query(`SELECT ${columnas} ${join} WHERE ${condiciones} ORDER BY b.creado_en DESC,b.id DESC LIMIT $${args.length+2} OFFSET $${args.length+3}`,[organizacionId,...args,tamano,(pagina-1)*tamano])]);
 return {total:conteo.rows[0].total,pagina,tamano,eventos:registros.rows};
}
export async function consultarExportacion(db:Pick<Pool,'query'>,organizacionId:string,{condiciones,args}:Filtros){
 const {rows}=await db.query(`SELECT ${columnas} ${join} WHERE ${condiciones} ORDER BY b.creado_en DESC,b.id DESC LIMIT 5000`,[organizacionId,...args]);return rows;
}
