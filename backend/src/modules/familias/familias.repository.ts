import {nombreFamiliaSQL,unionReferenteSQL} from './identificacion-familia.repository.js';
import type { Pool } from 'pg';
import type { DatosFamilia } from './familias.domain.js';

// SQL tenant-scoped conservado de las rutas originales.
const columnas = `
  f.id, f.comunidad_id AS "comunidadId", c.nombre AS comunidad,
  f.numero_casa AS "numeroCasa", ${nombreFamiliaSQL} AS "nombreReferencia",
  f.direccion_referencia AS "direccionReferencia", f.activo,
  f.creado_en AS "creadoEn", f.actualizado_en AS "actualizadoEn",
  f.nombre_referencia AS "nombreHistorico", 'FAM-'||f.codigo_expediente AS codigo,
  rm.id AS "referenteId", rm.referente_tipo AS "referenteTipo"
`;


export async function consultarComunidadesParaFamilias(pool: Pool, organizacionId: string) {
  return pool.query(
      `SELECT id, nombre, municipio FROM comunidades
       WHERE organizacion_id = $1 AND activo ORDER BY nombre, id`,
      [organizacionId],
    );
}

export async function consultarFamiliasPorOrganizacion(pool: Pool, organizacionId: string) {
  return pool.query(
      `SELECT ${columnas},
          (SELECT count(*)::int FROM miembros_familia mf
           WHERE mf.familia_id = f.id AND mf.fecha_salida IS NULL) AS "integrantesRegistrados",
          (SELECT count(*)::int FROM perfiles_familia pf
           WHERE pf.familia_id = f.id) AS "evaluacionesRegistradas"
       FROM familias f
       JOIN comunidades c ON c.id=f.comunidad_id ${unionReferenteSQL}
       WHERE c.organizacion_id = $1
       ORDER BY f.activo DESC, f.actualizado_en DESC, f.id DESC LIMIT 500`,
      [organizacionId],
    );
}

export async function consultarFamiliaPorId(pool: Pool, familiaId: string, organizacionId: string) {
  return pool.query(
      `SELECT ${columnas},
          (SELECT count(*)::int FROM miembros_familia mf WHERE mf.familia_id=f.id AND mf.fecha_salida IS NULL) AS "integrantesRegistrados",
          (SELECT count(*)::int FROM perfiles_familia pf WHERE pf.familia_id=f.id) AS "evaluacionesRegistradas"
       FROM familias f JOIN comunidades c ON c.id=f.comunidad_id ${unionReferenteSQL}
       WHERE f.id = $1 AND c.organizacion_id = $2`,
      [familiaId, organizacionId],
    );
}

export async function insertarFamilia(pool: Pool, datos: DatosFamilia, organizacionId: string) {
  return pool.query(
      `INSERT INTO familias (comunidad_id, nombre_referencia, numero_casa, direccion_referencia)
       SELECT c.id, $2, NULLIF($3, ''), NULLIF($4, '')
       FROM comunidades c WHERE c.id = $1 AND c.organizacion_id = $5 AND c.activo
       RETURNING id`,
      [datos.comunidadId, datos.nombreReferencia, datos.numeroCasa, datos.direccionReferencia, organizacionId],
    );
}

export async function editarFamilia(pool: Pool, familiaId: string, datos: DatosFamilia, activo: boolean, organizacionId: string) {
  return pool.query(
      `UPDATE familias f
       SET comunidad_id=$2, nombre_referencia=$3, numero_casa=NULLIF($4, ''),
           direccion_referencia=NULLIF($5, ''), actualizado_en=NOW()
       WHERE f.id=$1 AND f.activo=$6
         AND EXISTS (SELECT 1 FROM comunidades origen
                     WHERE origen.id=f.comunidad_id AND origen.organizacion_id=$7)
         AND EXISTS (SELECT 1 FROM comunidades destino
                     WHERE destino.id=$2 AND destino.organizacion_id=$7 AND destino.activo)`,
      [familiaId, datos.comunidadId, datos.nombreReferencia, datos.numeroCasa,
        datos.direccionReferencia, activo, organizacionId],
    );
}

/** Cambia solo el estado y registra auditoría en la misma transacción. */
export async function cambiarEstadoFamilia(pool:Pool,id:string,activo:boolean,actor:string,org:string):Promise<boolean>{
 const cliente=await pool.connect();
 try{
  await cliente.query('BEGIN');
  const anterior=await cliente.query<{activo:boolean}>(`SELECT f.activo FROM familias f
   JOIN comunidades c ON c.id=f.comunidad_id AND c.organizacion_id=$2
   WHERE f.id=$1 FOR UPDATE OF f`,[id,org]);
  if(!anterior.rowCount){await cliente.query('ROLLBACK');return false;}
  if(anterior.rows[0].activo!==activo){
   await cliente.query(`UPDATE familias f SET activo=$3,actualizado_en=NOW()
    WHERE f.id=$1 AND EXISTS (SELECT 1 FROM comunidades c WHERE c.id=f.comunidad_id AND c.organizacion_id=$2)`,[id,org,activo]);
   await cliente.query(`INSERT INTO bitacora_auditoria(usuario_id,accion,nombre_entidad,entidad_id,valores_anteriores,valores_nuevos)
    VALUES($1,'CAMBIAR_ESTADO_FAMILIA','familias',$2,$3::jsonb,$4::jsonb)`,
    [actor,id,JSON.stringify({activo:anterior.rows[0].activo}),JSON.stringify({activo})]);
  }
  await cliente.query('COMMIT');return true;
 }catch(error){await cliente.query('ROLLBACK');throw error;}finally{cliente.release();}
}
