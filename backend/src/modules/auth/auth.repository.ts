import type {QueryRunner} from './auth.domain.js';
export function rolesUsuario(db:QueryRunner,usuarioId:string){return db.query(`SELECT DISTINCT r.nombre
       FROM usuarios_roles ur
       JOIN roles r ON r.id = ur.rol_id
      WHERE ur.usuario_id = $1
        AND r.activo = TRUE
      ORDER BY r.nombre`,[usuarioId]);}
export function permisosUsuario(db:QueryRunner,usuarioId:string){return db.query(`SELECT DISTINCT p.codigo
       FROM usuarios_roles ur
       JOIN roles r ON r.id = ur.rol_id AND r.activo = TRUE
       JOIN roles_permisos rp ON rp.rol_id = r.id
       JOIN permisos p ON p.id = rp.permiso_id
      WHERE ur.usuario_id = $1
        AND NOT EXISTS (
          SELECT 1 FROM organizaciones_roles_permisos_restringidos bloqueado
          JOIN usuarios u ON u.id=ur.usuario_id
          WHERE bloqueado.organizacion_id=u.organizacion_id
            AND bloqueado.rol_id=r.id AND bloqueado.permiso_id=p.id
        )
        AND NOT EXISTS (
          SELECT 1 FROM usuarios_permisos_restringidos restr
          JOIN usuarios u ON u.id=ur.usuario_id
          WHERE restr.usuario_id=ur.usuario_id
            AND restr.organizacion_id=u.organizacion_id
            AND restr.permiso_id=p.id
        )
      ORDER BY p.codigo`,[usuarioId]);}
export function insertarToken(db:QueryRunner,usuarioId:string,tokenHash:string,expira:Date,ipAddress:string|null,userAgent:string|null){return db.query(`INSERT INTO tokens_refresco
      (usuario_id, hash_token, expira_en, direccion_ip, agente_usuario)
     VALUES ($1, $2, $3, $4, $5)`,[usuarioId,tokenHash,expira,ipAddress,userAgent]);}
export function buscarUsuarioPorEmail(db:QueryRunner,email:string,bloquear=false){return db.query(`SELECT u.id,
            u.email,
            u.hash_contrasena,
            u.version_credenciales,
            u.activo,
            u.debe_cambiar_contrasena,
            NULLIF(CONCAT_WS(' ', p.primer_nombre, p.primer_apellido), '') AS nombre,
            o.id AS organizacion_id,
            o.nombre AS organizacion_nombre,
            o.slug AS organizacion_slug
       FROM usuarios u
       JOIN organizaciones o ON o.id = u.organizacion_id AND o.activo = TRUE
       LEFT JOIN empleados e ON e.id = u.empleado_id
       LEFT JOIN personas p ON p.id = e.persona_id
      WHERE LOWER(u.email) = LOWER($1)
      LIMIT 1 ${bloquear?'FOR UPDATE OF u':''}`,[email.trim()]);}
export function registrarUltimoAcceso(db:QueryRunner,usuarioId:string){return db.query('UPDATE usuarios SET ultimo_acceso_en = NOW() WHERE id = $1',[usuarioId]);}
export function auditarInicio(db:QueryRunner,usuarioId:string,ipAddress:string|null,userAgent:string|null){return db.query(`INSERT INTO bitacora_auditoria (usuario_id, accion, nombre_entidad, entidad_id, direccion_ip, agente_usuario)
     VALUES ($1, 'INICIO_SESION', 'usuarios', $1, $2, $3)`,[usuarioId,ipAddress,userAgent]);}
export function bloquearSesion(db:QueryRunner,hash:string){return db.query(`SELECT t.id,
              u.id AS usuario_id,
              u.email,
              u.activo,
              u.debe_cambiar_contrasena,
              u.version_credenciales,
              NULLIF(CONCAT_WS(' ', p.primer_nombre, p.primer_apellido), '') AS nombre,
              o.id AS organizacion_id,
              o.nombre AS organizacion_nombre,
              o.slug AS organizacion_slug
         FROM tokens_refresco t
         JOIN usuarios u ON u.id = t.usuario_id
         JOIN organizaciones o ON o.id = u.organizacion_id AND o.activo = TRUE
         LEFT JOIN empleados e ON e.id = u.empleado_id
         LEFT JOIN personas p ON p.id = e.persona_id
        WHERE t.hash_token = $1
          AND t.revocado_en IS NULL
          AND t.expira_en > NOW()
          AND u.activo = TRUE
        FOR UPDATE OF t, u`,[hash]);}
export function revocarToken(db:QueryRunner,id:string){return db.query('UPDATE tokens_refresco SET revocado_en = NOW() WHERE id = $1',[id]);}
export function revocarPorHash(db:QueryRunner,hash:string){return db.query(`UPDATE tokens_refresco
        SET revocado_en = COALESCE(revocado_en, NOW())
      WHERE hash_token = $1
      RETURNING usuario_id`,[hash]);}
export function auditarCierre(db:QueryRunner,usuarioId:string){return db.query(`INSERT INTO bitacora_auditoria (usuario_id, accion, nombre_entidad, entidad_id)
       VALUES ($1, 'CIERRE_SESION', 'usuarios', $1)`,[usuarioId]);}
export function buscarUsuarioActual(db:QueryRunner,usuarioId:string){return db.query(`SELECT u.id,
            u.email,
            u.debe_cambiar_contrasena,
            NULLIF(CONCAT_WS(' ', p.primer_nombre, p.primer_apellido), '') AS nombre,
            o.id AS organizacion_id,
            o.nombre AS organizacion_nombre,
            o.slug AS organizacion_slug
       FROM usuarios u
       JOIN organizaciones o ON o.id = u.organizacion_id AND o.activo = TRUE
       LEFT JOIN empleados e ON e.id = u.empleado_id
       LEFT JOIN personas p ON p.id = e.persona_id
      WHERE u.id = $1
        AND u.activo = TRUE
      LIMIT 1`,[usuarioId]);}
export function consultarHash(db:QueryRunner,usuarioId:string){return db.query('SELECT hash_contrasena FROM usuarios WHERE id = $1 AND activo = TRUE LIMIT 1',[usuarioId]);}
export function actualizarContrasena(db:QueryRunner,nextHash:string,usuarioId:string){return db.query(`UPDATE usuarios
          SET hash_contrasena = $1,
              debe_cambiar_contrasena = FALSE,
              actualizado_en = NOW()
        WHERE id = $2`,[nextHash,usuarioId]);}
export function revocarSesiones(db:QueryRunner,usuarioId:string){return db.query(`UPDATE tokens_refresco
          SET revocado_en = COALESCE(revocado_en, NOW())
        WHERE usuario_id = $1`,[usuarioId]);}
export function auditarCambio(db:QueryRunner,usuarioId:string){return db.query(`INSERT INTO bitacora_auditoria (usuario_id, accion, nombre_entidad, entidad_id)
       VALUES ($1, 'CAMBIO_CONTRASENA', 'usuarios', $1)`,[usuarioId]);}

export function bloquearUsuarioPorRefresh(db:QueryRunner,hash:string){return db.query(`SELECT u.id FROM usuarios u JOIN tokens_refresco t ON t.usuario_id=u.id WHERE t.hash_token=$1 FOR UPDATE OF u`,[hash]);}
export function bloquearHashUsuario(db:QueryRunner,usuarioId:string){return db.query(`SELECT hash_contrasena FROM usuarios WHERE id=$1 AND activo FOR UPDATE`,[usuarioId]);}
