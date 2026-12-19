-- Aplicar antes de desplegar la revisión de autenticación. Sin cambios destructivos.
BEGIN;
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS version_credenciales integer NOT NULL DEFAULT 0;

-- Invalida acceso y renovación cuando cambia la contraseña, correo u organización,
-- incluso si la modificación proviene de la administración de usuarios.
CREATE OR REPLACE FUNCTION semilla_versionar_credenciales() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW.hash_contrasena IS DISTINCT FROM OLD.hash_contrasena
    OR NEW.email IS DISTINCT FROM OLD.email
    OR NEW.organizacion_id IS DISTINCT FROM OLD.organizacion_id THEN
   NEW.version_credenciales := OLD.version_credenciales + 1;
   UPDATE tokens_refresco SET revocado_en=COALESCE(revocado_en,NOW())
    WHERE usuario_id=OLD.id AND revocado_en IS NULL;
 END IF;
 RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_version_credenciales ON usuarios;
CREATE TRIGGER trg_version_credenciales BEFORE UPDATE OF hash_contrasena,email,organizacion_id
 ON usuarios FOR EACH ROW EXECUTE FUNCTION semilla_versionar_credenciales();

CREATE TABLE IF NOT EXISTS recuperaciones_contrasena (
 hash_token text PRIMARY KEY CHECK (length(hash_token)=64),
 usuario_id uuid NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
 organizacion_id uuid NOT NULL REFERENCES organizaciones(id),
 version_credenciales integer NOT NULL,
 expira_en timestamptz NOT NULL,
 creado_en timestamptz NOT NULL DEFAULT NOW(),
 consumido_en timestamptz
);
CREATE INDEX IF NOT EXISTS idx_recuperaciones_usuario ON recuperaciones_contrasena(usuario_id);
CREATE INDEX IF NOT EXISTS idx_recuperaciones_expira ON recuperaciones_contrasena(expira_en);
CREATE TABLE IF NOT EXISTS limites_recuperacion (
 clave text PRIMARY KEY CHECK (length(clave)=64),
 ventana_en timestamptz NOT NULL,
 intentos integer NOT NULL CHECK(intentos>0)
);
CREATE INDEX IF NOT EXISTS idx_limites_recuperacion_ventana ON limites_recuperacion(ventana_en);
COMMIT;
