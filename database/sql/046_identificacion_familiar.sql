-- Identificación estable del expediente y referente como integrante, no como copia de persona.
-- Aditiva; aplicar primero en desarrollo. Los expedientes anteriores no se reclasifican.
BEGIN;
ALTER TABLE familias ADD COLUMN IF NOT EXISTS codigo_expediente BIGINT GENERATED ALWAYS AS IDENTITY;
CREATE UNIQUE INDEX IF NOT EXISTS idx_familias_codigo_expediente ON familias(codigo_expediente);
ALTER TABLE miembros_familia ADD COLUMN IF NOT EXISTS referente_tipo VARCHAR(20)
  CHECK (referente_tipo IN ('MADRE','PADRE','ABUELA','ABUELO','TUTOR','OTRO'));
CREATE UNIQUE INDEX IF NOT EXISTS idx_miembros_referente_activo
  ON miembros_familia(familia_id) WHERE referente_tipo IS NOT NULL AND fecha_salida IS NULL;
COMMIT;
