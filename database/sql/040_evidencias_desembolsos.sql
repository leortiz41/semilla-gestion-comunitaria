BEGIN;
CREATE TABLE IF NOT EXISTS evidencias_desembolso (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 pago_id UUID NOT NULL REFERENCES pagos(id) ON DELETE RESTRICT,
 registrado_por_usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
 tipo VARCHAR(40) NOT NULL CHECK(tipo IN ('RECIBO_FIRMADO','COMPROBANTE_TRANSFERENCIA','ENTREGA_CHEQUE','COBRO_CHEQUE','OTRO')),
 clave_r2 TEXT NOT NULL UNIQUE,
 tipo_mime VARCHAR(60) NOT NULL CHECK(tipo_mime IN ('application/pdf','image/jpeg','image/png')),
 tamano_bytes INTEGER NOT NULL CHECK(tamano_bytes BETWEEN 1 AND 10485760),
 creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_evidencias_desembolso_pago ON evidencias_desembolso(pago_id,creado_en);
COMMIT;
