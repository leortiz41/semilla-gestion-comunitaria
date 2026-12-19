# Plantillas documentales

Catálogo, persistencia y API administrativa. El editor y el consumo desde impresión siguen pendientes.

## Arquitectura
ADR-006: configuración institucional administra formatos; módulos operativos conservan sus datos y reglas. Dominio valida campos obligatorios, orden, textos, color y firmas. Repositorio parametrizado, servicio sin Pool, controlador HTTP y composición. No HTML/CSS arbitrario ni valores financieros editables. Contratos conservan su gestor existente.

## Migración
Respaldar y confirmar Neon Development. Ejecutar database/sql/045_plantillas_documentales.sql después de 044. Es aditiva e idempotente. No ejecutar en producción hasta validar. Cada publicación agrega una fila con autor y fecha; no sobrescribe versiones. La clave compuesta evita publicaciones concurrentes duplicadas. La FK del autor exige pertenencia al tenant y restringe su eliminación física.

## API
Bajo /api/configuracion-institucional, autenticación y ADMINISTRADOR con usuarios.gestionar:
- GET /plantillas: catálogo y última versión de cada tipo; ausencia significa formato predeterminado aún no personalizado.
- GET /plantillas/:tipo/historial?antes=2147483647: hasta 20 versiones, descendentes; siguiente cursor es última versión recibida.
- PUT /plantillas/:tipo: {versionEsperada, configuracion}; versión 0 para primera publicación; 409 si quedó desactualizada.
La organización y el autor provienen exclusivamente de la sesión. La fila de versión conserva trazabilidad de publicación; aún no hay registro de emisión ni copia de datos de cada documento. No equivale a archivar un PDF. No se habilita lectura operativa hasta integrar el motor y sus permisos.
