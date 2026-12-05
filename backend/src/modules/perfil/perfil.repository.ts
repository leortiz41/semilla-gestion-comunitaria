import type {Pool} from 'pg';
import type {FotoPerfil} from './perfil.domain.js';
type DB=Pick<Pool,'query'>;
export function consultarPerfil(db:DB,usuario:string,org:string){return db.query(`SELECT u.id,u.email,u.ultimo_acceso_en AS "ultimoAcceso",
   NULLIF(CONCAT_WS(' ',p.primer_nombre,p.primer_apellido),'') AS "nombreRegistro",
   pf.nombre_visible AS "nombreVisible",pf.foto_base64 AS "fotoBase64",pf.foto_tipo AS "fotoTipo",
   o.nombre AS organizacion
   FROM usuarios u JOIN organizaciones o ON o.id=u.organizacion_id AND o.activo
   LEFT JOIN empleados e ON e.id=u.empleado_id LEFT JOIN personas p ON p.id=e.persona_id
   LEFT JOIN perfiles_usuarios pf ON pf.usuario_id=u.id AND pf.organizacion_id=u.organizacion_id
   WHERE u.id=$1 AND u.organizacion_id=$2 AND u.activo LIMIT 1`,[usuario,org]);}
export function bloquearCuenta(db:DB,usuario:string,org:string){return db.query(`SELECT id FROM usuarios WHERE id=$1 AND organizacion_id=$2 AND activo FOR UPDATE`,[usuario,org]);}
export function guardarPerfil(db:DB,usuario:string,org:string,nombre:string,archivo:FotoPerfil|null){return db.query(`INSERT INTO perfiles_usuarios(usuario_id,organizacion_id,nombre_visible,foto_base64,foto_tipo)
   VALUES ($1,$2,$3,$4,$5)
   ON CONFLICT(usuario_id) DO UPDATE SET
    nombre_visible=EXCLUDED.nombre_visible,foto_base64=EXCLUDED.foto_base64,
    foto_tipo=EXCLUDED.foto_tipo,actualizado_en=NOW()`,[usuario,org,nombre.trim()||null,archivo?.datos||null,archivo?.tipo||null]);}
export function auditarPerfil(db:DB,usuario:string){return db.query(`INSERT INTO bitacora_auditoria(usuario_id,accion,nombre_entidad,entidad_id,valores_nuevos)
   VALUES ($1,'ACTUALIZAR_PERFIL_PROPIO','usuarios',$1,$2::jsonb)`,[usuario,JSON.stringify({nombreVisibleActualizado:true,fotografiaActualizada:true})]);}
