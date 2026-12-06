import type { Pool } from 'pg';
import type { ZonaResumen } from './zonas.domain.js';
type DB=Pick<Pool,'query'>;
export async function consultarZonas(db:DB,organizacionId:string){
 return (await db.query<ZonaResumen>(`SELECT id, nombre, descripcion, activo FROM zonas WHERE organizacion_id = $1 ORDER BY activo DESC, nombre ASC`,[organizacionId])).rows;
}
export async function insertarZona(db:DB,organizacionId:string,nombre:string,descripcion:string|null){
 return (await db.query<ZonaResumen>(`INSERT INTO zonas (organizacion_id, nombre, descripcion) VALUES ($1, $2, $3) RETURNING id, nombre, descripcion, activo`,[organizacionId,nombre,descripcion])).rows[0];
}
export async function actualizarZona(db:DB,organizacionId:string,zonaId:string,nombre:string,descripcion:string|null){
 return (await db.query<ZonaResumen>(`UPDATE zonas SET nombre = $3, descripcion = $4, actualizado_en = NOW() WHERE id = $1 AND organizacion_id = $2 RETURNING id, nombre, descripcion, activo`,[zonaId,organizacionId,nombre,descripcion])).rows[0]??null;
}
export async function actualizarEstadoZona(db:DB,organizacionId:string,zonaId:string,activo:boolean){
 return (await db.query<ZonaResumen>(`UPDATE zonas SET activo = $3, actualizado_en = NOW() WHERE id = $1 AND organizacion_id = $2 RETURNING id, nombre, descripcion, activo`,[zonaId,organizacionId,activo])).rows[0]??null;
}
