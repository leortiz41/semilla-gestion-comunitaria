import type {ClienteInicializacion,EstadoInicializacion} from './inicializacion.domain.js';
type DB=Pick<ClienteInicializacion,'query'>;
export function bloquearEstado(db:DB){return db.query<EstadoInicializacion>(`SELECT consumido_en, usuario_id, intentos_fallidos, ventana_intentos_inicia_en, bloqueado_hasta
         FROM inicializacion_superadministrador
        WHERE id = 1
        FOR UPDATE`);}
export function buscarSuperadmin(db:DB){return db.query<{id:string}>(`SELECT u.id
       FROM usuarios u
       JOIN usuarios_roles ur ON ur.usuario_id = u.id
       JOIN roles r ON r.id = ur.rol_id
      WHERE r.nombre = 'SUPERADMINISTRADOR'
      LIMIT 1`);}
export function consumirExistente(db:DB,id:string){return db.query(`UPDATE inicializacion_superadministrador
        SET consumido_en = COALESCE(consumido_en, NOW()),
            usuario_id = COALESCE(usuario_id, $1),
            actualizado_en = NOW()
      WHERE id = 1`,[id]);}
export function guardarIntento(db:DB,intentos:number,inicio:Date|null,bloqueadoHasta:Date|null,ahora:Date){return db.query(`UPDATE inicializacion_superadministrador
        SET intentos_fallidos = $1,
            ventana_intentos_inicia_en = $2,
            bloqueado_hasta = $3,
            ultimo_intento_en = $4,
            actualizado_en = $4
      WHERE id = 1`,[intentos,inicio,bloqueadoHasta,ahora]);}
export function consultarEstado(db:DB){return db.query<Pick<EstadoInicializacion,'consumido_en'>>('SELECT consumido_en FROM inicializacion_superadministrador WHERE id = 1');}
export function consultarSuperadmin(db:DB){return db.query(`SELECT 1
           FROM usuarios_roles ur
           JOIN roles r ON r.id = ur.rol_id
          WHERE r.nombre = 'SUPERADMINISTRADOR'
          LIMIT 1`);}
export function bloquearOrganizacion(db:DB,slug:string){return db.query<{id:string}>('SELECT id FROM organizaciones WHERE slug = $1 AND activo = TRUE FOR UPDATE',[slug]);}
export function consultarRol(db:DB){return db.query<{id:string}>("SELECT id FROM roles WHERE nombre = 'SUPERADMINISTRADOR' AND activo = TRUE LIMIT 1");}
export function consultarCorreo(db:DB,correo:string){return db.query('SELECT 1 FROM usuarios WHERE LOWER(email) = $1 LIMIT 1',[correo]);}
export function insertarUsuario(db:DB,correo:string,hash:string,org:string){return db.query<{id:string}>(`INSERT INTO usuarios (email, hash_contrasena, organizacion_id, debe_cambiar_contrasena)
       VALUES ($1, $2, $3, FALSE)
       RETURNING id`,[correo,hash,org]);}
export function insertarRol(db:DB,usuario:string,rol:string){return db.query('INSERT INTO usuarios_roles (usuario_id, rol_id) VALUES ($1, $2)',[usuario,rol]);}
export function auditarInicializacion(db:DB,usuario:string,valores:string,ip:string|null,agente:string|null){return db.query(`INSERT INTO bitacora_auditoria
        (usuario_id, accion, nombre_entidad, entidad_id, valores_nuevos, direccion_ip, agente_usuario)
       VALUES ($1, 'INICIALIZACION_SUPERADMINISTRADOR_GRAFICA', 'usuarios', $1, $2::jsonb, $3, $4)`,[usuario,valores,ip,agente]);}
export function consumirInicializacion(db:DB,usuario:string){return db.query(`UPDATE inicializacion_superadministrador
          SET consumido_en = NOW(),
              usuario_id = $1,
              intentos_fallidos = 0,
              bloqueado_hasta = NULL,
              ultimo_intento_en = NOW(),
              actualizado_en = NOW()
        WHERE id = 1`,[usuario]);}
