import type {ClienteCredencialesTemporales} from './credenciales.domain.js';
type DB=Pick<ClienteCredencialesTemporales,'query'>;
export function bloquearOrganizacion(db:DB,org:string){return db.query<{id:string}>('SELECT id FROM organizaciones WHERE id = $1 AND activo = TRUE FOR UPDATE',[org]);}
export function bloquearCuenta(db:DB,usuario:string,org:string){return db.query<{id:string;email:string;activo:boolean}>(`SELECT id, email, activo
         FROM usuarios
        WHERE id = $1 AND organizacion_id = $2
        FOR UPDATE`,[usuario,org]);}
export function consultarRoles(db:DB,usuario:string){return db.query<{nombre:string}>(`SELECT r.nombre
         FROM usuarios_roles ur
         JOIN roles r ON r.id = ur.rol_id
        WHERE ur.usuario_id = $1 AND r.activo = TRUE
        ORDER BY r.nombre`,[usuario]);}
export function actualizarCredencial(db:DB,hash:string,usuario:string){return db.query(`UPDATE usuarios
          SET hash_contrasena = $1,
              debe_cambiar_contrasena = TRUE,
              actualizado_en = NOW()
        WHERE id = $2`,[hash,usuario]);}
export function revocarSesiones(db:DB,usuario:string){return db.query(`UPDATE tokens_refresco
          SET revocado_en = COALESCE(revocado_en, NOW())
        WHERE usuario_id = $1`,[usuario]);}
export function auditarCredencial(db:DB,actor:string,usuario:string,valores:string,accion:string){return db.query(`INSERT INTO bitacora_auditoria
        (usuario_id, accion, nombre_entidad, entidad_id, valores_nuevos)
       VALUES ($1, $4, 'usuarios', $2, $3::jsonb)`,[actor,usuario,valores,accion]);}
