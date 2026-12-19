-- Portada opcional por organización. NULL conserva el paisaje de SEMILLA.
ALTER TABLE configuraciones_institucionales
 ADD COLUMN IF NOT EXISTS pdf_portada TEXT
 CHECK (pdf_portada IS NULL OR (length(pdf_portada) <= 560023 AND pdf_portada LIKE 'data:image/jpeg;base64,%'));
