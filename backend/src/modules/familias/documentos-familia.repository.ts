import type {Pool,PoolClient} from 'pg';
const consultaBase = `
  FROM documentos_familia d
  JOIN familias f ON f.id = d.familia_id
  JOIN comunidades c ON c.id = f.comunidad_id
  WHERE d.familia_id=$1 AND c.organizacion_id=$2
`;


export function consultarDocumentos(db:Pick<Pool,'query'>,familiaId:string,org:string){return db.query(`SELECT d.id, d.perfil_id AS "perfilId", d.tipo_documento AS "tipoDocumento",
              d.nombre_archivo AS "nombreArchivo", d.tipo_mime AS "tipoMime",
              d.tamano_bytes AS "tamanoBytes", d.estado, d.observaciones,
              d.creado_en AS "creadoEn", d.revisado_en AS "revisadoEn"
       ${consultaBase} ORDER BY d.creado_en DESC, d.id DESC LIMIT 200`,[familiaId,org]);}
export function consultarDocumento(db:Pick<Pool,'query'>,familiaId:string,org:string,documentoId:string){return db.query(`SELECT d.archivo_clave AS clave, d.nombre_archivo AS nombre
       ${consultaBase} AND d.id=$3 LIMIT 1`,[familiaId,org,documentoId]);}
export function actualizarRevision(db:PoolClient,familiaId:string,org:string,documentoId:string,estado:string,motivo:string,usuario:string){return db.query(`UPDATE documentos_familia d SET
          estado=$4, observaciones=NULLIF($5,''), revisado_por_usuario_id=$6,
          revisado_en=NOW(), actualizado_en=NOW()
       FROM familias f JOIN comunidades c ON c.id=f.comunidad_id
       WHERE d.id=$3 AND d.familia_id=$1 AND f.id=d.familia_id
         AND c.organizacion_id=$2 AND d.estado='PENDIENTE'
         AND d.cargado_por_usuario_id<>$6
       RETURNING d.id, d.estado`,[familiaId,org,documentoId,estado,motivo,usuario]);}
export function auditarRevision(db:PoolClient,usuario:string,documentoId:string,familiaId:string,estado:string,motivo:string){return db.query(`INSERT INTO bitacora_auditoria (usuario_id, accion, nombre_entidad, entidad_id, valores_nuevos)
       VALUES ($1, 'REVISAR_DOCUMENTO_FAMILIAR', 'documentos_familia', $2, $3::jsonb)`,[usuario,documentoId,JSON.stringify({familiaId,estado,motivo})]);}
