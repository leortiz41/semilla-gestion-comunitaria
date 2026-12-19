import type {Pool} from 'pg';
import type {TipoPlantilla,PlantillaDocumental} from './plantillas.domain.js';
type DB=Pick<Pool,'query'>;
export type VersionPlantilla={tipo:TipoPlantilla;version:number;configuracion:PlantillaDocumental;autorId:string;creadoEn:Date};
const columnas='tipo,version,configuracion,autor_id AS "autorId",creado_en AS "creadoEn"';
export async function listarPlantillas(db:DB,org:string){
 const r=await db.query<VersionPlantilla>(`SELECT DISTINCT ON(tipo) ${columnas} FROM plantillas_documentales_versiones WHERE organizacion_id=$1 ORDER BY tipo,version DESC`,[org]);
 return r.rows;
}
export async function historialPlantilla(db:DB,org:string,tipo:TipoPlantilla,antes:number){
 const r=await db.query<VersionPlantilla>(`SELECT ${columnas} FROM plantillas_documentales_versiones WHERE organizacion_id=$1 AND tipo=$2 AND version<$3 ORDER BY version DESC LIMIT 21`,[org,tipo,antes]);
 return {versiones:r.rows.slice(0,20),hayMas:r.rows.length>20};
}
export async function publicarPlantilla(db:DB,org:string,autor:string,tipo:TipoPlantilla,esperada:number,d:PlantillaDocumental){
 const r=await db.query<VersionPlantilla>(`INSERT INTO plantillas_documentales_versiones(organizacion_id,tipo,version,configuracion,autor_id)
 SELECT $1::uuid,$2::varchar,$3::integer+1,$4::jsonb,$5::uuid
 FROM organizaciones o JOIN usuarios u ON u.organizacion_id=o.id AND u.id=$5 AND u.activo
 WHERE o.id=$1 AND o.activo AND $3::integer=(SELECT COALESCE(MAX(version),0) FROM plantillas_documentales_versiones WHERE organizacion_id=$1 AND tipo=$2::varchar)
 ON CONFLICT(organizacion_id,tipo,version) DO NOTHING RETURNING ${columnas}`,[org,tipo,esperada,JSON.stringify(d),autor]);
 return r.rows[0]??null;
}
