# Operación — SEMILLA, semana 9

**Fecha de corte:** 13 de diciembre de 2026  
**Ambientes:** desarrollo (develop) y producción (Render, Vercel, Neon y Cloudflare R2).  
**Estado:** entrega parcial verificable; los pendientes no equivalen a cumplimiento.

## 1. Disponibilidad

Endpoint público: https://semilla-api.onrender.com/api/health. No requiere sesión. En producción, el 13/12/2026 a las 19:56:05 UTC, curl -i devolvió HTTP/2 200, JSON con status=ok, environment=production, database.status=connected y database.latencyMs=3. Los 3 ms corresponden al chequeo de base de datos, no a la latencia HTTP completa.

En develop, backend/src/server.ts monta backend/src/modules/health/health.routes.ts e inyecta checkDatabaseConnection de backend/src/config/database.ts. La consulta SELECT 1 reutiliza el pool. El router devuelve 200 si la base está conectada y 503 si no está configurada, hay error o falla el verificador; agrega Cache-Control: no-store y limita los campos de la respuesta. La cabecera no apareció en la comprobación de producción, por lo que no se acredita el despliegue de la revisión nueva. El tiempo de conexión del pool es 10 s; el límite independiente de ejecución de la consulta permanece pendiente.

### Monitoreo externo y alertas

Sentry Uptime: monitor 11264671 creado y habilitado según evidencia del responsable, GET al endpoint público, intervalo 5 min, timeout 60 s, dos fallos y dos éxitos consecutivos, alerta por correo al equipo. Prueba del monitor reportada exitosa. Pendiente verificar check-ins periódicos, recepción de correo y recuperación sin provocar caída de producción.

## 2. Registros y errores

El chequeo de PostgreSQL registra un JSON con level, event=database.healthcheck.failed, timestamp y mensaje genérico, sin incluir el error crudo ni credenciales. Render es el lugar de consulta de registros del backend. Sentry Node y React 11.27.0 integrados en develop; activación explícita por entorno y DSN. Captura manual mínima: HTTP 500 que alcanza el manejador global de Express y errores de renderizado capturados por Error Boundary. beforeSend reconstruye el evento con lista cerrada de campos técnicos; no conserva excepción cruda, solicitud, usuario ni breadcrumbs. Integraciones automáticas deshabilitadas, sin replay ni trazas. No equivale a cobertura de todos los errores ni garantiza ausencia de metadatos de transporte.

## 3. Rendimiento y accesibilidad

Línea base aportada por el responsable mediante npm run build (Vite 8.3.5, 2855 módulos transformados):

| Recurso | Antes (kB) | Gzip antes (kB) | Después |
|---|---:|---:|---|
| HTML | 2.20 | 0.99 | Pendiente |
| JavaScript inicial | 1891.88 | 573.10 | Pendiente |
| CSS | 213.71 | 39.18 | Pendiente |
| Logo PNG | 925.30 | No reportado | Pendiente |

La compilación evidencia tamaño de recursos, no Web Vitals. App.tsx importa estáticamente los módulos; evaluar React.lazy/Suspense y optimización del PNG después de medir la línea base del navegador.

| Pantalla | LCP antes/después | INP antes/después | CLS antes/después |
|---|---|---|---|
| Proyectos | Pendiente | Pendiente | Pendiente |
| Familias | Pendiente | Pendiente | Pendiente |
| Pagos | Pendiente | Pendiente | Pendiente |

Procedimiento: usar compilación de producción y cuenta de prueba; Lighthouse Mobile en navegación para LCP y CLS, Chrome Performance con interacciones representativas para INP; repetir con el mismo dispositivo simulado, red, datos y condiciones de caché. Metas: LCP <= 2.5 s, INP <= 200 ms y CLS <= 0.1. Auditar contraste, etiquetas, teclado, foco, textos alternativos y ancho 360 px; conservar capturas y resultados antes/después. No se han acreditado aún estas mediciones ni correcciones.

## 4. Respaldos y restauración

Alcance: PostgreSQL en Neon y evidencias en Cloudflare R2. Pendiente verificar retención, automatización y destino independiente de las copias. Restaurar una copia de base de datos y objetos de prueba en ambiente aislado, verificar integridad y acceso autorizado, registrar fecha, duración, resultado y recuperación de muestras. No restaurar sobre producción ni publicar credenciales o datos institucionales.

Fecha de restauración: 2026-12-13. Resultado: restauración lógica PostgreSQL exitosa en ambiente local aislado. RPO/RTO: por definir con la institución.

## 5. Calidad y evidencias

- develop d9c4522: router en carpeta propia, cinco pruebas HTTP aisladas en backend/tests/health.test.ts.
- Validación local posterior aportada por el responsable: 7/7 pruebas del Quality Gate; 11 excepciones vigentes, 0 ciclos, 0 importaciones no resueltas; Architecture Quality Gate APROBADO. El comando encadenado alcanzó el gate; el conteo final de pruebas generales no se compartió explícitamente.
- Prueba pública del endpoint: 13/12/2026, 19:56 UTC, HTTP 200 y base conectada.
- Inspección de privacidad de eventos Sentry, alerta recibida, despliegue, restauración, Web Vitals antes/después, PWA en producción, revisión UX, reportes/embudo, notificación de negocio y aceptación de seis flujos requieren evidencia adicional. Verificar también metadatos y página 404. No declarar módulo completo hasta cerrar estos puntos.

## 6. Respuesta ante incidentes

Ante alerta, comprobar endpoint y registros de Render/Sentry, revisar Neon si falla la dependencia, registrar hora e impacto, aplicar corrección en develop y validar antes de desplegar. Confirmar recuperación con el monitor y documentar causa y acciones. No usar datos de producción para pruebas de fallo.

## 7. PWA y presentación web (develop)

Service worker público /sw.js registrado solo en compilaciones de producción y contexto seguro. Caché semilla-offline-v1 dedicada exclusivamente a /offline.html; navegaciones GET del mismo origen usan red primero, excluyendo /api. No se almacenan respuestas API ni expedientes en esta caché. Prueba aportada por el responsable el 13/12/2026: Vite preview localhost:4173, emulación Galaxy A55 360 × 800, DevTools Offline activo, worker #703 activated and is running y pantalla offline visible. Compilación previa al manifest: 2855 módulos, 408 ms de Vite, JS 1892.11 kB (gzip 573.21). Recuperación en línea e instalación local en Mac comprobadas por el responsable; acceso autenticado y carga de zonas desde PWA instalada. Pendiente inspección de Cache Storage.

Iconos PNG 192/512/180/32 derivados de logo-semilla-app.png, manifest standalone, favicon, Apple Touch Icon y metadatos Open Graph en develop. robots.txt desaconseja indexación de todas las rutas por privacidad institucional; no sustituye autorización. 404.html estático creado; pendiente comprobar código HTTP 404 real en Vercel. Manifest, favicon e instalación local comprobados por el responsable. Pendiente optimizar tamaño de iconos, instalación en teléfono físico y despliegue. Los iconos generados usan PNG sin compresión DEFLATE efectiva; optimizar antes del cierre de rendimiento.

## 8. Evidencias de observabilidad y recuperación — 13/12/2026 (hora local de Honduras)

- Backend: 331/331 pruebas generales reportadas antes de corregir el tipo ErrorEvent (a6ea01b); validación posterior alcanzó Quality Gate APROBADO, 7/7 pruebas del gate, 11 excepciones vigentes, 0 ciclos y 0 imports no resueltos. No se informó el conteo general posterior.
- Frontend: SDK 11.27.0, auditoría npm sin vulnerabilidades reportadas, compilación posterior a afdc9f6 confirmada por el responsable. No se aportaron tamaños nuevos ni salida completa del gate posterior al frontend.
- Capturas de Sentry aportadas por el responsable: SEMILLA-BACKEND-2 y SEMILLA-FRONTEND-1, un evento sintético recibido por proyecto desde desarrollo. No representan incidentes de producción. Inspección del JSON de ambos eventos pendiente.
- Chrome y Brave en perfiles habituales bloquearon el envío frontend con ERR_BLOCKED_BY_CLIENT. Chrome en perfil invitado permitió la entrega. No se identificó el bloqueador concreto; la telemetría cliente puede ser incompleta. No se eluden las protecciones del navegador. flush=true no acredita entrega por sí mismo.
- Error Boundary en frontend/src/componentes/estructura/ErrorBoundary.tsx, integrado en main.tsx. Prueba opt-in únicamente en Vite DEV: /?pruebaErrorBoundary=1; Volver a intentar retira el parámetro y recarga. Commits 82cd6c2 y 230eca2. Pantalla, recuperación y evento render validados por el responsable mediante los seis criterios de aceptación. No usar para provocar fallos en producción.
- CORS de desarrollo: localhost y 127.0.0.1 en puertos 5173/4173, sin ampliar orígenes de producción (931986e, af4bf55). OPTIONS desde localhost:4173 devolvió 204 y cabeceras de origen y credenciales; PWA autenticada comprobada. Pendiente confirmar rechazo de origen no autorizado.
- SDK en producción: pendiente habilitación y validación tras despliegue autorizado. Mantener captura mínima, no registrar DSN ni datos privados en evidencias.

### Validación de recuperación y privacidad — 13/12/2026 (hora local de Honduras)

- El responsable confirmó los seis criterios de aceptación: error controlado de renderizado, pantalla de recuperación visible, botón Volver a intentar funcional, recuperación de la aplicación, evento render recibido en Sentry y ausencia de IP visible en el evento nuevo.
- La captura de configuración organizacional muestra activadas las tres opciones de limpieza de datos y prevención de almacenamiento de IP. La captura del segundo evento sintético frontend (3a1ed724) muestra ausencia de IP visible; el agregado histórico conserva un usuario asociado a eventos anteriores.
- Pendiente revisar JSON completo de los eventos, repetir comprobación de privacidad en backend, verificar alertas y habilitación de los SDK en producción tras despliegue autorizado. La validación visual no certifica ausencia de todos los datos personales ni elimina eventos históricos.

### Optimización de carga modular — 13/12/2026

Commit `4211ba5`: 15 componentes con React.lazy y Suspense; se conservan navegación, sesión y permisos. Compilación local confirmada por el responsable (Vite 8.3.5): archivo JS principal 1893.03 → 256.92 kB (gzip 573.71 → 78.88 kB); CSS principal 213.71 → 24.03 kB (gzip 39.18 → 6.00 kB). Compilación 546 → 480 ms. El responsable confirmó apertura y uso normal de los módulos propuestos en preview. Dashboard conserva un chunk de 569.29 kB; pendiente optimización adicional. Los tamaños de archivos principales no equivalen al tráfico total de una sesión. Pendientes auditorías comparables después de optimizar y mediciones INP y pantallas internas.

## Métrica de negocio — 2026-12-13 (Honduras)
Consulta de solo lectura en Neon production, organización Ministerio Sal y Luz, sin filtros: Avances validados = 0. Se utilizó la misma condición estado_revision='VALIDADO' y unión por proyecto/comunidad que dashboard.repository.ts. Decisión propuesta: priorizar registro de avances, evidencias y validación antes de reportar resultados ejecutados. Restauración de snapshot intentada sin reemplazar producción; Neon rechazó por límite de ramas (HTTP 422). Restauración lógica local completada, según la evidencia siguiente.

## Restauración de prueba PostgreSQL — 2026-12-13

Evidencia de terminal aportada por el responsable: respaldo lógico pg_dump en formato custom, 592 KiB, archivo privado fuera del repositorio. Restauración con pg_restore --no-owner --no-acl --exit-on-error en base local semilla_restauracion_prueba, PostgreSQL 18.7 (Homebrew), sin errores reportados. Verificación mediante psql el 2026-12-13 a las 23:00:20 (hora de Honduras): proyectos 0, familias 0, usuarios 4. El procedimiento indicado utilizó development como origen; la cadena de conexión no se registró y no se verificó independientemente su rama ni los conteos de origen. No se modificó producción. Resultado: recuperación lógica comprobada mediante lectura de tablas restauradas; la restauración de objetos R2 y la comparación de conteos con origen permanecen pendientes.
