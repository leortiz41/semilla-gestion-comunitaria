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
       ${consultaBase} ORDER BY d.creado_en DESC, d.id DESC`,[familiaId,org]);}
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
export function consultarFamiliaCarga(db:Pick<Pool,'query'>,familia:string,org:string){return db.query(`SELECT f.id FROM familias f JOIN comunidades c ON c.id=f.comunidad_id WHERE f.id=$1 AND c.organizacion_id=$2 AND f.activo`,[familia,org]);}
export function insertarDocumento(db:PoolClient,d:{id:string;familia:string;org:string;usuario:string;tipo:string;mime:string;clave:string;nombre:string;tamano:number}){
 return db.query(`INSERT INTO documentos_familia(id,familia_id,tipo_documento,nombre_archivo,archivo_clave,tipo_mime,tamano_bytes,cargado_por_usuario_id)
 SELECT $3,f.id,$4,$5,$6,$7,$8,$9 FROM familias f JOIN comunidades c ON c.id=f.comunidad_id WHERE f.id=$1 AND c.organizacion_id=$2 AND f.activo
 RETURNING id`,[d.familia,d.org,d.id,d.tipo,d.nombre,d.clave,d.mime,d.tamano,d.usuario]);
}
export function auditarCarga(db:PoolClient,d:{usuario:string;id:string;familia:string;tipo:string;mime:string;tamano:number}){
 return db.query(`INSERT INTO bitacora_auditoria(usuario_id,accion,nombre_entidad,entidad_id,valores_nuevos) VALUES($1,'CARGAR_DOCUMENTO_FAMILIAR','documentos_familia',$2,$3::jsonb)`,[d.usuario,d.id,JSON.stringify({familiaId:d.familia,tipo:d.tipo,mime:d.mime,tamano:d.tamano})]);
}

export function retirarDocumento(db:PoolClient,familia:string,org:string,id:string){return db.query(`DELETE FROM documentos_familia d USING familias f, comunidades c
 WHERE d.id=$3 AND d.familia_id=$1 AND f.id=d.familia_id AND c.id=f.comunidad_id AND c.organizacion_id=$2
 RETURNING d.id,d.archivo_clave AS clave,d.tipo_documento AS tipo,d.nombre_archivo AS nombre,d.estado`,[familia,org,id]);}
export function auditarRetiro(db:PoolClient,usuario:string,familia:string,d:{id:string;tipo:string;nombre:string;estado:string}){return db.query(`INSERT INTO bitacora_auditoria(usuario_id,accion,nombre_entidad,entidad_id,valores_anteriores) VALUES($1,'RETIRAR_DOCUMENTO_FAMILIAR','documentos_familia',$2,$3::jsonb)`,[usuario,d.id,JSON.stringify({familiaId:familia,tipo:d.tipo,nombre:d.nombre,estado:d.estado})]);}
