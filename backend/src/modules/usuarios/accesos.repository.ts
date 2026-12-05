import type {Pool} from 'pg';
type DB=Pick<Pool,'query'>;
export function consultarCuentas(db:DB,args:unknown[]=[]){return db.query(`SELECT u.id,u.email,u.activo,u.debe_cambiar_contrasena AS "debeCambiarContrasena",
     COALESCE(ARRAY(SELECT DISTINCT r.nombre FROM usuarios_roles ur JOIN roles r ON r.id=ur.rol_id AND r.activo
       WHERE ur.usuario_id=u.id ORDER BY r.nombre),ARRAY[]::text[]) AS roles,
     COALESCE(ARRAY(SELECT DISTINCT p.codigo FROM usuarios_roles ur JOIN roles r ON r.id=ur.rol_id AND r.activo
       JOIN roles_permisos rp ON rp.rol_id=r.id JOIN permisos p ON p.id=rp.permiso_id
       WHERE ur.usuario_id=u.id AND NOT EXISTS (
        SELECT 1 FROM organizaciones_roles_permisos_restringidos br
        WHERE br.organizacion_id=u.organizacion_id AND br.rol_id=r.id AND br.permiso_id=p.id
       ) ORDER BY p.codigo),ARRAY[]::text[]) AS "permisosBase",
     COALESCE(ARRAY(SELECT p.codigo FROM usuarios_permisos_restringidos restr
       JOIN permisos p ON p.id=restr.permiso_id
       WHERE restr.usuario_id=u.id AND restr.organizacion_id=$1 ORDER BY p.codigo),ARRAY[]::text[]) AS "permisosRestringidos"
     FROM usuarios u WHERE u.organizacion_id=$1
       AND NOT EXISTS (SELECT 1 FROM usuarios_roles ur JOIN roles r ON r.id=ur.rol_id
        WHERE ur.usuario_id=u.id AND r.nombre='SUPERADMINISTRADOR')
     ORDER BY u.email LIMIT 500`,args);}
export function consultarPermisos(db:DB,args:unknown[]=[]){return db.query('SELECT codigo,modulo,descripcion FROM permisos ORDER BY modulo,codigo',args);}
export function consultarPerfiles(db:DB,args:unknown[]=[]){return db.query(`SELECT r.nombre,r.descripcion,r.activo,
      ARRAY(SELECT p.codigo FROM roles_permisos rp JOIN permisos p ON p.id=rp.permiso_id
      WHERE rp.rol_id=r.id ORDER BY p.codigo) AS permisos,
      ARRAY(SELECT p.codigo FROM organizaciones_roles_permisos_restringidos bloqueado
        JOIN permisos p ON p.id=bloqueado.permiso_id
        WHERE bloqueado.rol_id=r.id AND bloqueado.organizacion_id=$2 ORDER BY p.codigo)
        AS "permisosRestringidos"
      FROM roles r WHERE r.nombre=ANY($1::text[]) ORDER BY r.nombre`,args);}
export function bloquearOrganizacionCuenta(db:DB,args:unknown[]=[]){return db.query('SELECT id FROM organizaciones WHERE id=$1 AND activo FOR UPDATE',args);}
export function verificarAdminCuenta(db:DB,args:unknown[]=[]){return db.query(`SELECT 1 FROM usuarios u JOIN usuarios_roles ur ON ur.usuario_id=u.id
   JOIN roles r ON r.id=ur.rol_id AND r.nombre='ADMINISTRADOR' AND r.activo
   WHERE u.id=$1 AND u.organizacion_id=$2 AND u.activo`,args);}
export function bloquearUsuario(db:DB,args:unknown[]=[]){return db.query('SELECT id FROM usuarios WHERE id=$1 AND organizacion_id=$2 AND activo FOR UPDATE',args);}
export function rolesUsuario(db:DB,args:unknown[]=[]){return db.query(`SELECT r.nombre FROM usuarios_roles ur JOIN roles r ON r.id=ur.rol_id
    WHERE ur.usuario_id=$1 AND r.activo`,args);}
export function permisosBaseUsuario(db:DB,args:unknown[]=[]){return db.query(`SELECT DISTINCT p.id,p.codigo FROM usuarios_roles ur
   JOIN roles r ON r.id=ur.rol_id AND r.activo JOIN roles_permisos rp ON rp.rol_id=r.id
   JOIN permisos p ON p.id=rp.permiso_id WHERE ur.usuario_id=$1
     AND NOT EXISTS (
      SELECT 1 FROM organizaciones_roles_permisos_restringidos bloq
      WHERE bloq.organizacion_id=$2 AND bloq.rol_id=r.id AND bloq.permiso_id=p.id
     )`,args);}
export function restriccionesUsuario(db:DB,args:unknown[]=[]){return db.query(`SELECT p.codigo FROM usuarios_permisos_restringidos restr
   JOIN permisos p ON p.id=restr.permiso_id WHERE restr.usuario_id=$1 AND restr.organizacion_id=$2`,args);}
export function eliminarRestriccionesUsuario(db:DB,args:unknown[]=[]){return db.query('DELETE FROM usuarios_permisos_restringidos WHERE usuario_id=$1 AND organizacion_id=$2',args);}
export function insertarRestriccionUsuario(db:DB,args:unknown[]=[]){return db.query(`INSERT INTO usuarios_permisos_restringidos
      (organizacion_id,usuario_id,permiso_id,actualizado_por_usuario_id) VALUES($1,$2,$3,$4)`,args);}
export function auditarPermisosUsuario(db:DB,args:unknown[]=[]){return db.query(`INSERT INTO bitacora_auditoria
    (usuario_id,accion,nombre_entidad,entidad_id,valores_anteriores,valores_nuevos)
    VALUES($1,'RESTRINGIR_PERMISOS_USUARIO','usuarios',$2,$3::jsonb,$4::jsonb)`,args);}
export function bloquearOrganizacionEstado(db:DB,args:unknown[]=[]){return db.query('SELECT id FROM organizaciones WHERE id=$1 AND activo FOR UPDATE',args);}
export function verificarAdminEstado(db:DB,args:unknown[]=[]){return db.query(`SELECT 1 FROM usuarios u JOIN usuarios_roles ur ON ur.usuario_id=u.id
   JOIN roles r ON r.id=ur.rol_id AND r.nombre='ADMINISTRADOR' AND r.activo
   WHERE u.id=$1 AND u.organizacion_id=$2 AND u.activo`,args);}
export function bloquearCuenta(db:DB,args:unknown[]=[]){return db.query('SELECT id,activo FROM usuarios WHERE id=$1 AND organizacion_id=$2 FOR UPDATE',args);}
export function consultarRetiro(db:DB,args:unknown[]=[]){return db.query(`SELECT 1 FROM bitacora_auditoria
    WHERE entidad_id=$1 AND nombre_entidad='usuarios' AND accion='RETIRAR_USUARIO_ORGANIZACION' LIMIT 1`,args);}
export function rolesCuenta(db:DB,args:unknown[]=[]){return db.query(`SELECT r.nombre FROM usuarios_roles ur JOIN roles r ON r.id=ur.rol_id
    WHERE ur.usuario_id=$1`,args);}
export function contarOtrosAdministradores(db:DB,args:unknown[]=[]){return db.query(`SELECT COUNT(DISTINCT u.id)::int AS total FROM usuarios u
    JOIN usuarios_roles ur ON ur.usuario_id=u.id JOIN roles r ON r.id=ur.rol_id AND r.activo
    WHERE u.organizacion_id=$1 AND u.activo AND r.nombre='ADMINISTRADOR' AND u.id<>$2`,args);}
export function actualizarEstado(db:DB,args:unknown[]=[]){return db.query('UPDATE usuarios SET activo=$1,actualizado_en=NOW() WHERE id=$2',args);}
export function revocarTokens(db:DB,args:unknown[]=[]){return db.query('UPDATE tokens_refresco SET revocado_en=COALESCE(revocado_en,NOW()) WHERE usuario_id=$1',args);}
export function auditarEstado(db:DB,args:unknown[]=[]){return db.query(`INSERT INTO bitacora_auditoria
   (usuario_id,accion,nombre_entidad,entidad_id,valores_anteriores,valores_nuevos)
   VALUES($1,'ESTADO_CUENTA_ORGANIZACION','usuarios',$2,$3::jsonb,$4::jsonb)`,args);}
export function bloquearOrganizacionRol(db:DB,args:unknown[]=[]){return db.query('SELECT id FROM organizaciones WHERE id=$1 AND activo FOR UPDATE',args);}
export function verificarAdminRol(db:DB,args:unknown[]=[]){return db.query(`SELECT 1 FROM usuarios u JOIN usuarios_roles ur ON ur.usuario_id=u.id
   JOIN roles r ON r.id=ur.rol_id AND r.nombre='ADMINISTRADOR' AND r.activo
   WHERE u.id=$1 AND u.organizacion_id=$2 AND u.activo`,args);}
export function consultarRol(db:DB,args:unknown[]=[]){return db.query('SELECT id FROM roles WHERE nombre=$1 AND activo',args);}
export function permisosBaseRol(db:DB,args:unknown[]=[]){return db.query(`SELECT p.id,p.codigo FROM roles_permisos rp JOIN permisos p ON p.id=rp.permiso_id
    WHERE rp.rol_id=$1`,args);}
export function restriccionesRol(db:DB,args:unknown[]=[]){return db.query(`SELECT p.codigo FROM organizaciones_roles_permisos_restringidos a
    JOIN permisos p ON p.id=a.permiso_id WHERE a.organizacion_id=$1 AND a.rol_id=$2`,args);}
export function eliminarRestriccionesRol(db:DB,args:unknown[]=[]){return db.query(`DELETE FROM organizaciones_roles_permisos_restringidos
    WHERE organizacion_id=$1 AND rol_id=$2`,args);}
export function insertarRestriccionRol(db:DB,args:unknown[]=[]){return db.query(`INSERT INTO organizaciones_roles_permisos_restringidos
    (organizacion_id,rol_id,permiso_id,actualizado_por_usuario_id) VALUES($1,$2,$3,$4)`,args);}
export function auditarPermisosRol(db:DB,args:unknown[]=[]){return db.query(`INSERT INTO bitacora_auditoria
   (usuario_id,accion,nombre_entidad,entidad_id,valores_anteriores,valores_nuevos)
   VALUES($1,'ACTUALIZAR_PERMISOS_ROL_TENANT','roles',$2,$3::jsonb,$4::jsonb)`,args);}
