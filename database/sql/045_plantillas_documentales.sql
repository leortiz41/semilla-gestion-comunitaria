BEGIN;
CREATE TABLE IF NOT EXISTS plantillas_documentales_versiones (
 organizacion_id UUID NOT NULL REFERENCES organizaciones(id) ON DELETE CASCADE,
 tipo VARCHAR(60) NOT NULL CHECK(tipo IN ('solicitud_pago','autorizacion_pago','orden_desembolso','comprobante_desembolso','expediente_desembolso','ficha_proyecto','expediente_familia','ficha_comunidad','informe_evidencias','informe_donante')),
 version INTEGER NOT NULL CHECK(version>0),
 configuracion JSONB NOT NULL CHECK(jsonb_typeof(configuracion)='object' AND octet_length(configuracion::text)<=16384),
 autor_id UUID NOT NULL,
 creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 PRIMARY KEY(organizacion_id,tipo,version),
 FOREIGN KEY(autor_id,organizacion_id) REFERENCES usuarios(id,organizacion_id)
);
COMMIT;
