# Bitácora — Semana 9: Listo para el mercado

**Fecha:** 13 de diciembre de 2026  
**Proyecto:** SEMILLA — Gestión Comunitaria  
**Responsable:** Milton Leonel Ortiz Baca  
**Rama de trabajo:** develop

## Objetivo

Avanzar en la preparación operativa del producto mediante disponibilidad, experiencia de usuario y rendimiento, reutilizando la arquitectura modular existente y documentando resultados comprobables.

## Trabajo realizado

- Auditoría inicial de Git: develop limpio y sincronizado en a81e6e8. Se identificó el endpoint existente GET /api/health; no se creó una ruta duplicada.
- 1ab3bc7: HTTP 200 únicamente con PostgreSQL conectado, 503 ante indisponibilidad o falta de configuración; cabecera no-store.
- 6b6896b: registros estructurados de errores sin objeto crudo. El cambio de forma de consulta dejó de ser detectado por el auditor AST; 197286c restauró la consulta literal y conservó registros seguros. El timeout independiente de ejecución sigue pendiente.
- 2c61324, 2c5228c y 75b216f: separación del router, inyección de dependencia y cinco pruebas HTTP aisladas de disponibilidad y protección de datos.
- d9c4522: traslado a backend/src/modules/health/health.routes.ts y actualización de imports; eliminación de la ubicación anterior, sin alterar las pruebas arquitectónicas.
- Auditoría inicial de App.tsx: importaciones estáticas de módulos administrativos; carga diferida y optimización del logotipo identificadas como candidatas, aún sin aplicar.
- Sentry seleccionado como plataforma de disponibilidad, errores y rendimiento, evitando duplicar con UptimeRobot. Configuración y pruebas sintéticas efectuadas posteriormente; ver continuación de observabilidad.

## Evidencias

| Evidencia | Resultado |
|---|---|
| Pruebas generales previas al ajuste modular | 322 de 323 aprobadas; único fallo de ubicación del router |
| Validación posterior al ajuste | Secuencia de validación alcanzó Quality Gate aprobado; conteo final general no aportado explícitamente |
| Pruebas del Quality Gate | 7 de 7 aprobadas |
| Excepciones vigentes | 11, sin nuevas excepciones detectadas |
| Ciclos e imports no resueltos | 0 y 0 |
| Endpoint producción, 13/12/2026 19:56 UTC | HTTP 200, PostgreSQL conectado, latencia de chequeo 3 ms |
| Compilación frontend | 2855 módulos; JS 1891.88 kB (gzip 573.10), logo 925.30 kB, CSS 213.71 kB |

Detalle y procedimiento de verificación: [operacion.md](../operacion.md). La respuesta pública no mostró no-store, por lo que no se confirma aún el despliegue de los cambios de develop.

## Pendientes de cierre

- Verificar check-ins, entrega de alerta y recuperación de Sentry Uptime; inspeccionar privacidad de eventos y probar Error Boundary; habilitar SDK en producción tras despliegue autorizado.
- Medir LCP, INP y CLS antes/después en Proyectos, Familias y Pagos; validar accesibilidad y corregir hallazgos.
- Completar y comprobar PWA, pantalla sin conexión segura, metadatos y 404.
- Configurar respaldos de base y archivos y ejecutar restauración aislada documentada.
- Verificar métrica clave, embudo, exportación, permisos, notificación de negocio e integración externa con manejo de fallos.
- Acreditar seis flujos completos en producción y sus pruebas; validar despliegue de los cambios y publicar release semana-9 sobre la revisión correspondiente, indicando alcance real.

## Aprendizaje y decisiones

La prueba de composición detectó una desviación real y obligó a ubicar el router dentro del módulo health. El control de excepciones también evidenció una limitación del análisis estático; no se eliminó la excepción para ocultar la consulta. La disponibilidad puntual no sustituye monitoreo continuo y el tamaño de compilación no sustituye Web Vitals. Mantener develop, módulos con carpetas propias y documentación de defensa fuera del repositorio. Esta bitácora registra avance parcial, no certifica cumplimiento integral del módulo.

## Continuación del bloque PWA — 13/12/2026

- PR #65 integrado en main, commit e7a30e3; etiqueta remota semana-9 confirmada por el responsable. Los cambios siguientes permanecen en develop, sin mover la etiqueta.
- 0209eff, 450801c, 888b137, c7edc52 y 77d9423: pantalla offline, service worker, robots.txt, 404 y registro en producción.
- Evidencia local aportada: compilación exitosa (2855 módulos, 408 ms), worker activo y pantalla offline en emulación 360 × 800. No equivale a prueba física ni de producción.
- 02bb29f, 17ca5e7 y a109e73: iconos derivados del logo, manifest y enlaces/metadatos HTML. Instalación local, manifest y recuperación en línea comprobados; pendiente teléfono físico y respuesta HTTP 404 en producción. Consultar operacion.md.

## Continuación del bloque de observabilidad — 13/12/2026

- Sentry Uptime monitor 11264671 habilitado y prueba reportada exitosa; alerta configurada por correo. Entrega de alerta y check-ins periódicos pendientes de evidencia.
- Sentry Node y React 11.27.0; eventos mínimos con filtro beforeSend, sin integraciones automáticas, replay ni trazas. Correcciones de tipos a6ea01b y afdc9f6. Auditorías npm sin vulnerabilidades reportadas.
- 331 pruebas generales aprobadas antes de la corrección de tipo del backend; gate posterior aprobado (7/7, 11 excepciones, 0 ciclos, 0 imports no resueltos). Compilación frontend posterior confirmada por el responsable.
- Evidencia visual: SEMILLA-BACKEND-2 y SEMILLA-FRONTEND-1 recibidos en Sentry, un evento sintético por proyecto. Chrome invitado permitió envío tras bloqueos en perfiles habituales; no se identificó extensión concreta. No se acredita captura en producción ni privacidad completa hasta revisar JSON.
- 82cd6c2 y 230eca2: prueba de Error Boundary opt-in solo en DEV, con recuperación que elimina el parámetro de prueba. Validación funcional confirmada por el responsable (6/6 criterios).
- PWA instalada localmente y autenticada; CORS preview corregido (931986e, af4bf55), preflight 204 comprobado. Pendiente validaciones de producción y teléfono físico.
- Se mantienen develop, main y etiqueta semana-9 sin promoción ni movimiento de la etiqueta en esta etapa. Evidencias detalladas en [operacion.md](../operacion.md).

### Validación de recuperación y privacidad — 13/12/2026 (hora local de Honduras)

- El responsable confirmó los seis criterios de aceptación: error controlado de renderizado, pantalla de recuperación visible, botón Volver a intentar funcional, recuperación de la aplicación, evento render recibido en Sentry y ausencia de IP visible en el evento nuevo.
- La captura de configuración organizacional muestra activadas las tres opciones de limpieza de datos y prevención de almacenamiento de IP. La captura del segundo evento sintético frontend (3a1ed724) muestra ausencia de IP visible; el agregado histórico conserva un usuario asociado a eventos anteriores.
- Pendiente revisar JSON completo de los eventos, repetir comprobación de privacidad en backend, verificar alertas y habilitación de los SDK en producción tras despliegue autorizado. La validación visual no certifica ausencia de todos los datos personales ni elimina eventos históricos.

### Optimización de carga modular — 13/12/2026

Commit `4211ba5`: 15 componentes con React.lazy y Suspense; se conservan navegación, sesión y permisos. Compilación local confirmada por el responsable (Vite 8.3.5): archivo JS principal 1893.03 → 256.92 kB (gzip 573.71 → 78.88 kB); CSS principal 213.71 → 24.03 kB (gzip 39.18 → 6.00 kB). Compilación 546 → 480 ms. El responsable confirmó apertura y uso normal de los módulos propuestos en preview. Dashboard conserva un chunk de 569.29 kB; pendiente optimización adicional. Los tamaños de archivos principales no equivalen al tráfico total de una sesión. Pendientes auditorías comparables después de optimizar y mediciones INP y pantallas internas.
