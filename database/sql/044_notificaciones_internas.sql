BEGIN;
CREATE TABLE IF NOT EXISTS notificaciones_internas (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 organizacion_id UUID NOT NULL,
 usuario_id UUID NOT NULL,
 tipo VARCHAR(80) NOT NULL,
 titulo VARCHAR(200) NOT NULL,
 mensaje TEXT NOT NULL CHECK(length(mensaje) BETWEEN 1 AND 4000),
 referencia_id UUID,
 clave_idempotencia VARCHAR(200) NOT NULL,
 creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 leido_en TIMESTAMPTZ,
 FOREIGN KEY(usuario_id,organizacion_id) REFERENCES usuarios(id,organizacion_id) ON DELETE CASCADE,
 UNIQUE(organizacion_id,usuario_id,clave_idempotencia)
);
CREATE INDEX IF NOT EXISTS idx_notificaciones_internas_bandeja ON notificaciones_internas(organizacion_id,usuario_id,creado_en DESC,id DESC);
CREATE INDEX IF NOT EXISTS idx_notificaciones_internas_no_leidas ON notificaciones_internas(organizacion_id,usuario_id) WHERE leido_en IS NULL;
COMMIT;
