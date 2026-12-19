BEGIN;
ALTER TABLE vinculaciones_telegram ADD COLUMN IF NOT EXISTS chat_pendiente BIGINT CHECK(chat_pendiente>0);
ALTER TABLE vinculaciones_telegram ADD COLUMN IF NOT EXISTS confirmacion_hash VARCHAR(64) CHECK(confirmacion_hash ~ '^[0-9a-f]{64}$');
ALTER TABLE vinculaciones_telegram ADD COLUMN IF NOT EXISTS confirmacion_expira_en TIMESTAMPTZ;
ALTER TABLE vinculaciones_telegram ADD CONSTRAINT ck_telegram_confirmacion_completa CHECK (
 (chat_pendiente IS NULL AND confirmacion_hash IS NULL AND confirmacion_expira_en IS NULL)
 OR (chat_pendiente IS NOT NULL AND confirmacion_hash IS NOT NULL AND confirmacion_expira_en IS NOT NULL AND chat_id IS NULL AND codigo_hash IS NULL)
);
COMMIT;
