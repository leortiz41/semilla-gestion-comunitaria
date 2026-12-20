# ADR 007 — Trabajo de campo sin conexión y sincronización segura

**Fecha:** 19/12/2026. **Estado:** Retirada del producto (piloto histórico).

**Nota de retiro:** el piloto se retira de la aplicación en `develop`. Este ADR conserva la decisión experimental como antecedente, no como arquitectura vigente. La [propuesta integrada](../propuestas/experiencia-offline-integrada.md) requiere una decisión nueva antes de implementarse.

## Contexto

El personal de Campo visita comunidades con conectividad intermitente. Una PWA instalable que solo muestra una página de error no permite registrar avances durante una jornada. SEMILLA debe conservar el aislamiento entre organizaciones, los permisos y la validación de avances del servidor definidos en los ADR 002, 003 y 006.

## Alternativas consideradas

- Mantener una PWA únicamente de lectura: simple, pero no resuelve la captura de avances.
- Cachear indiscriminadamente respuestas API y guardar mutaciones sin cifrar: mayor cobertura inicial, pero expone información privada y dificulta controlar autorizaciones y duplicados.
- Implementar un espacio offline acotado, cifrado y con sincronización de borradores: limita el alcance inicial y conserva la autoridad del backend.
- Adoptar una base distribuida o motor general de replicación: añade infraestructura, conflictos y complejidad innecesarios para el piloto.

## Decisión

Adoptar la tercera alternativa de forma incremental.

1. **Shell público:** el service worker utiliza un precache versionado generado desde el build de Vite. No guarda API, credenciales ni archivos privados R2. La instalación requiere una primera carga con conexión.
2. **Separación de responsabilidades:** los módulos de infraestructura offline gestionan persistencia y borradores; la pantalla de trabajo offline coordina la interacción. La API existente sigue gobernando el dominio. No se añaden dependencias entre módulos de negocio ni se modifica el esquema de PostgreSQL.
3. **Alcance:** una jornada de Campo, un proyecto y sus actividades asignadas. Solo se registran avances en borrador. Las fotografías y el envío a revisión se completan en línea. No se habilitan expedientes, pagos ni administración sin conexión.
4. **Persistencia local:** una bóveda IndexedDB cifrada con AES-GCM, IV y sal aleatorios, PBKDF2-SHA256 (600.000 iteraciones) y frase independiente de al menos doce caracteres. La clave permanece en memoria durante el desbloqueo. No se persisten tokens ni contraseñas de cuenta. Las escrituras comprueban la revisión para prevenir sobreescrituras concurrentes.
5. **Autorización:** se exige sesión válida al preparar y sincronizar; al sincronizar se comprueban identidad, organización, permisos y asignaciones. El acceso local tiene una vigencia de 24 horas para el uso normal de la interfaz. El cierre de sesión bloquea la bóveda. El servidor conserva la última palabra sobre cada operación.
6. **Sincronización:** se reusa el contrato existente de creación de avances y la misma clave UUID de idempotencia para reintentos. Los rechazos de negocio y conflictos se conservan para revisión; un 409 no se interpreta automáticamente como éxito. La sincronización se intenta con la pantalla activa y se ofrece una acción manual.

## Consecuencias y riesgos

- Se puede trabajar sin red después de preparar la jornada, sin incorporar un segundo backend ni duplicar sus reglas.
- El almacenamiento depende del navegador; perder la frase, limpiar el sitio o sufrir una expulsión de almacenamiento puede provocar pérdida de borradores pendientes.
- El cifrado local no protege frente a código malicioso ejecutado en el mismo origen mientras la bóveda está desbloqueada. La vigencia local no equivale a revocación remota instantánea ni a una garantía frente a manipulación del reloj. Limitar el piloto a dispositivos controlados y datos no sensibles.
- No se promete sincronización con la aplicación cerrada ni replicación general de SEMILLA. La carga offline de fotografías, conciliación de conflictos y ampliación a otros módulos requieren evaluación y pruebas independientes.

## Verificación y criterios de aceptación

- CI global: pruebas unitarias del frontend, compilación y pruebas del build PWA; compilación y regresión completa del backend; auditoría de dependencias.
- Architecture Quality Gate: pruebas de sus reglas y comprobación de los límites del ADR 006, sin nuevas excepciones.
- Pruebas offline automatizadas: cifrado, autorización local, borradores, precache y exclusión de solicitudes privadas.
- Antes de ampliar el piloto: verificar en Android e iPhone el modo avión, reapertura, persistencia, recuperación de conexión, reintentos, cambios de identidad/organización, expiración, almacenamiento lleno y concurrencia. Comprobar que el servidor conserva un único borrador y que la revisión mantiene sus permisos. Estas pruebas en dispositivos todavía están pendientes.

## Referencias

- [ADR 006 — Arquitectura modular por capas](006-arquitectura-modular-por-capas.md)
- [Guía de trabajo offline y protocolo de pruebas](../trabajo-sin-conexion.md)
