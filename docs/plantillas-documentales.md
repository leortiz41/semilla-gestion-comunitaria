# Plantillas documentales — diseño incremental

Estado: catálogo y validación de dominio inicial. No existe aún API, persistencia ni editor conectado.

## Decisiones compatibles con ADR-006
- Configuración institucional administra formatos; los módulos operativos conservan sus reglas y datos.
- El catálogo define identificadores estables de campos y campos obligatorios. El servidor valida orden, visibilidad, títulos, firmas, pie y color.
- No se acepta HTML, CSS arbitrario ni valores financieros personalizados. Los textos deben renderizarse como texto, nunca como HTML.
- Contratos conservan su gestor versionado existente; no duplicar ese almacenamiento.

## Persistencia prevista
Tabla de versiones con clave (organizacion_id, tipo, version), configuración JSONB, autor y fecha. Publicación transaccional con control de versión esperada y auditoría; lectura limitada a organización autenticada. No aceptar organización desde el cliente. Reutilizar permisos de configuración institucional para edición. El formato predeterminado se usa cuando no existe versión publicada.

Antes de habilitar el editor: migración incremental numerada según el último SQL de develop, pruebas de aislamiento y concurrencia, API autenticada y motor que resuelva campos a partir de datos autorizados. No se considera archivado un documento por guardar su plantilla; la emisión histórica requerirá guardar una referencia a la versión y una copia o instantánea de datos.
