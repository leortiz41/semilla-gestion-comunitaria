import type {Pool} from 'pg';
import type {DatosFamilia,DatosReferente,FiltrosFamilia,TipoReferente} from './familias.domain.js';

// La identidad visible se obtiene del integrante vigente; el texto histórico es solo respaldo.
export const nombreFamiliaSQL=`COALESCE(NULLIF(concat_ws(' ',rp.primer_nombre,rp.segundo_nombre,rp.primer_apellido,rp.segundo_apellido),''), NULLIF(f.nombre_referencia,''), 'FAM-'||f.codigo_expediente)`;
export const unionReferenteSQL=`LEFT JOIN miembros_familia rm ON rm.familia_id=f.id AND rm.fecha_salida IS NULL AND rm.referente_tipo IS NOT NULL
 LEFT JOIN personas rp ON rp.id=rm.persona_id`;
const normalizar=(columna:string)=>`translate(lower(COALESCE(${columna},'')), 'áéíóúüñàèìòùâêîôûäëïöü', 'aeiouunaeiouaeiouaeiou')`;

export async function buscarFamilias(pool:Pool,org:string,filtros:FiltrosFamilia){
 const {tokens,campo,estado,comunidad,pagina,limite}=filtros;
 const {rows}=await pool.query(`WITH base AS (
  SELECT f.id,f.comunidad_id AS "comunidadId",c.nombre AS comunidad,f.nombre_referencia AS "nombreHistorico",
  ${nombreFamiliaSQL} AS "nombreReferencia", 'FAM-'||f.codigo_expediente AS codigo,
  rm.id AS "referenteId",rm.referente_tipo AS "referenteTipo", f.numero_casa AS "numeroCasa",f.direccion_referencia AS "direccionReferencia",f.activo,f.actualizado_en AS "actualizadoEn",
  (SELECT count(*)::int FROM miembros_familia m WHERE m.familia_id=f.id AND m.fecha_salida IS NULL) AS "integrantesRegistrados",
  (SELECT count(*)::int FROM perfiles_familia pf WHERE pf.familia_id=f.id) AS "evaluacionesRegistradas",
  concat_ws(' ',rp.primer_nombre,rp.segundo_nombre,rp.primer_apellido,rp.segundo_apellido) AS referente,
  concat_ws(' ',rp.primer_apellido,rp.segundo_apellido) AS apellidos,
  (SELECT string_agg(concat_ws(' ',p.primer_nombre,p.segundo_nombre,p.primer_apellido,p.segundo_apellido),' ') FROM miembros_familia m JOIN personas p ON p.id=m.persona_id WHERE m.familia_id=f.id AND m.fecha_salida IS NULL) AS integrantes
  FROM familias f JOIN comunidades c ON c.id=f.comunidad_id ${unionReferenteSQL} WHERE c.organizacion_id=$1),
 filtradas AS (SELECT * FROM base b WHERE ($2::uuid IS NULL OR b."comunidadId"=$2) AND ($3='todas' OR b.activo=($3='activas'))
  AND NOT EXISTS(SELECT 1 FROM unnest($4::text[]) AS token WHERE strpos(${normalizar(`CASE $5 WHEN 'referente' THEN b.referente WHEN 'apellido' THEN COALESCE(NULLIF(b.apellidos,''),b."nombreHistorico",'') WHEN 'integrante' THEN b.integrantes WHEN 'codigo' THEN b.codigo ELSE concat_ws(' ',b."nombreReferencia",b."nombreHistorico",b.integrantes,b.codigo,b.comunidad,b."numeroCasa") END`)},token)=0)),
 pagina AS (SELECT id,"comunidadId",comunidad,"nombreHistorico","nombreReferencia",codigo,"referenteId","referenteTipo","numeroCasa","direccionReferencia",activo,"actualizadoEn","integrantesRegistrados","evaluacionesRegistradas" FROM filtradas ORDER BY activo DESC,"nombreReferencia",id LIMIT $6 OFFSET $7)
 SELECT COALESCE((SELECT json_agg(pagina ORDER BY activo DESC,"nombreReferencia",id) FROM pagina),'[]'::json) AS familias,
 (SELECT count(*)::int FROM filtradas) AS total, (SELECT count(*)::int FROM base WHERE activo) AS activas,
 (SELECT count(*)::int FROM base WHERE "evaluacionesRegistradas">0) AS evaluadas,(SELECT count(DISTINCT "comunidadId")::int FROM base) AS comunidades`,[org,comunidad,estado,tokens,campo,limite,(pagina-1)*limite]);
 return {...rows[0],pagina,limite};
}

/** CTE atómico: si la comunidad no es propia/activa no se crea ni persona ni familia. */
export async function registrarFamiliaConReferente(pool:Pool,datos:DatosFamilia,d:DatosReferente,org:string){
 const {rows}=await pool.query(`WITH familia AS (
  INSERT INTO familias(comunidad_id,nombre_referencia,numero_casa,direccion_referencia)
  SELECT id,NULLIF($2,''),NULLIF($3,''),NULLIF($4,'') FROM comunidades WHERE id=$1 AND organizacion_id=$5 AND activo RETURNING id),
 persona AS (INSERT INTO personas(primer_nombre,segundo_nombre,primer_apellido,segundo_apellido,ocupacion,telefono,estado_civil,fecha_nacimiento)
  SELECT $6,NULLIF($7,''),$8,NULLIF($9,''),NULLIF($10,''),NULLIF($12,''),NULLIF($13,''),$14::date FROM familia RETURNING id),
 miembro AS (INSERT INTO miembros_familia(familia_id,persona_id,referente_tipo)
 SELECT familia.id,persona.id,$11 FROM familia CROSS JOIN persona RETURNING familia_id)
 SELECT familia_id AS id FROM miembro`,[datos.comunidadId,datos.nombreReferencia??'',datos.numeroCasa,datos.direccionReferencia,org,d.primerNombre,d.segundoNombre,d.primerApellido,d.segundoApellido,d.ocupacion,d.tipo,d.telefono,d.estadoCivil,d.fechaNacimiento]);
 return rows[0]??null;
}

/** Serializa cambios de referente; un miembro ajeno o retirado no puede ser elegido. */
export async function asignarReferenteFamilia(pool:Pool,familiaId:string,miembroId:string,tipo:TipoReferente,org:string,actor:string){
 const db=await pool.connect();
 try {
  await db.query('BEGIN');
  const familia=await db.query(`SELECT f.id FROM familias f JOIN comunidades c ON c.id=f.comunidad_id WHERE f.id=$1 AND c.organizacion_id=$2 FOR UPDATE OF f`,[familiaId,org]);
  if(!familia.rowCount){await db.query('ROLLBACK');return false;}
  const miembro=await db.query(`SELECT id FROM miembros_familia WHERE id=$1 AND familia_id=$2 AND fecha_salida IS NULL FOR UPDATE`,[miembroId,familiaId]);
  if(!miembro.rowCount){await db.query('ROLLBACK');return false;}
  await db.query(`UPDATE miembros_familia SET referente_tipo=NULL,actualizado_en=NOW() WHERE familia_id=$1 AND referente_tipo IS NOT NULL AND fecha_salida IS NULL`,[familiaId]);
  await db.query(`UPDATE miembros_familia SET referente_tipo=$3,actualizado_en=NOW() WHERE id=$1 AND familia_id=$2`,[miembroId,familiaId,tipo]);
  await db.query(`INSERT INTO bitacora_auditoria(usuario_id,accion,nombre_entidad,entidad_id,valores_nuevos) VALUES($1,'ASIGNAR_REFERENTE_FAMILIA','familias',$2,$3::jsonb)`,[actor,familiaId,JSON.stringify({miembroId,tipo})]);
  await db.query('COMMIT');return true;
 }catch(error){await db.query('ROLLBACK');throw error;}finally{db.release();}
}
