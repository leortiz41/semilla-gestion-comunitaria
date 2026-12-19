-- 042: infraestructura multicanal de notificaciones (sin envíos automáticos).
BEGIN;
CREATE UNIQUE INDEX IF NOT EXISTS uq_usuarios_id_organizacion_notificaciones
 ON usuarios(id, organizacion_id);

CREATE TABLE IF NOT EXISTS preferencias_notificaciones (
 usuario_id UUID NOT NULL,
 organizacion_id UUID NOT NULL,
 canal VARCHAR(20) NOT NULL CHECK (canal IN ('CORREO','TELEGRAM','PUSH','WHATSAPP')),
 habilitado BOOLEAN NOT NULL DEFAULT FALSE,
 actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 PRIMARY KEY (usuario_id, organizacion_id, canal),
 FOREIGN KEY (usuario_id, organizacion_id) REFERENCES usuarios(id, organizacion_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS vinculaciones_telegram (
 usuario_id UUID NOT NULL,
 organizacion_id UUID NOT NULL,
 chat_id BIGINT CHECK (chat_id > 0),
 codigo_hash VARCHAR(64) UNIQUE CHECK (codigo_hash ~ '^[0-9a-f]{64}$'),
 codigo_expira_en TIMESTAMPTZ,
 vinculado_en TIMESTAMPTZ,
 PRIMARY KEY (usuario_id, organizacion_id),
 FOREIGN KEY (usuario_id, organizacion_id) REFERENCES usuarios(id, organizacion_id) ON DELETE CASCADE,
 CHECK ((codigo_hash IS NULL) = (codigo_expira_en IS NULL)),
 CHECK ((chat_id IS NULL) = (vinculado_en IS NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_vinculaciones_telegram_chat
 ON vinculaciones_telegram(chat_id) WHERE chat_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS notificaciones (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 organizacion_id UUID NOT NULL,
 usuario_id UUID NOT NULL,
 tipo VARCHAR(80) NOT NULL CHECK (length(trim(tipo)) > 0),
 canal VARCHAR(20) NOT NULL CHECK (canal IN ('CORREO','TELEGRAM','PUSH','WHATSAPP')),
 asunto VARCHAR(200) NOT NULL,
 mensaje TEXT NOT NULL CHECK (length(mensaje) BETWEEN 1 AND 4000),
 estado VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE'
  CHECK (estado IN ('PENDIENTE','PROCESANDO','ENVIADA','FALLIDA','CANCELADA')),
 intentos INTEGER NOT NULL DEFAULT 0 CHECK (intentos BETWEEN 0 AND 5),
 clave_idempotencia VARCHAR(200) NOT NULL CHECK (length(trim(clave_idempotencia)) > 0),
 referencia_id UUID,
 ultimo_error VARCHAR(200),
 proximo_intento_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 lease_token UUID,
 lease_expira_en TIMESTAMPTZ,
 proveedor_mensaje_id VARCHAR(200),
 creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 enviado_en TIMESTAMPTZ,
 FOREIGN KEY (usuario_id, organizacion_id) REFERENCES usuarios(id, organizacion_id) ON DELETE RESTRICT,
 UNIQUE (organizacion_id, canal, clave_idempotencia),
 CHECK ((lease_token IS NULL) = (lease_expira_en IS NULL)),
 CHECK ((estado = 'PROCESANDO') = (lease_token IS NOT NULL)),
 CHECK ((estado = 'ENVIADA') = (enviado_en IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS idx_notificaciones_pendientes
 ON notificaciones(proximo_intento_en, id) WHERE estado = 'PENDIENTE';
CREATE INDEX IF NOT EXISTS idx_notificaciones_lease
 ON notificaciones(lease_expira_en) WHERE estado = 'PROCESANDO';
CREATE INDEX IF NOT EXISTS idx_notificaciones_historial
 ON notificaciones(organizacion_id, usuario_id, creado_en DESC);
COMMENT ON COLUMN notificaciones.enviado_en IS 'Aceptación por el proveedor, no confirmación de lectura o entrega.';
COMMIT;
