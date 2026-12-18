-- Conserva documentos previos; admite fotografías específicas del expediente.
BEGIN;
ALTER TABLE documentos_familia DROP CONSTRAINT IF EXISTS documentos_familia_tipo_mime_check;
ALTER TABLE documentos_familia ADD CONSTRAINT documentos_familia_tipo_mime_check CHECK (
 (tipo_documento IN ('FOTO_FAMILIA','FOTO_VIVIENDA_ACTUAL') AND tipo_mime IN ('image/jpeg','image/png','image/webp'))
 OR (tipo_documento NOT IN ('FOTO_FAMILIA','FOTO_VIVIENDA_ACTUAL') AND tipo_mime='application/pdf')
);
COMMENT ON TABLE documentos_familia IS 'Metadatos de PDF y fotografías privadas de familias; contenidos en R2, no visibles para DONANTE.';
COMMIT;
