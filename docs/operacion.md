# Operación — SEMILLA, semana 9

**Fecha de corte:** 13 de diciembre de 2026  
**Ambientes:** desarrollo (develop) y producción (Render, Vercel, Neon y Cloudflare R2).  
**Estado:** entrega parcial verificable; los pendientes no equivalen a cumplimiento.

## 1. Disponibilidad

Endpoint público: https://semilla-api.onrender.com/api/health. No requiere sesión. En producción, el 13/12/2026 a las 19:56:05 UTC, curl -i devolvió HTTP/2 200, JSON con status=ok, environment=production, database.status=connected y database.latencyMs=3. Los 3 ms corresponden al chequeo de base de datos, no a la latencia HTTP completa.

En develop, backend/src/server.ts monta backend/src/modules/health/health.routes.ts e inyecta checkDatabaseConnection de backend/src/config/database.ts. La consulta SELECT 1 reutiliza el pool. El router devuelve 200 si la base está conectada y 503 si no está configurada, hay error o falla el verificador; agrega Cache-Control: no-store y limita los campos de la respuesta. La cabecera no apareció en la comprobación de producción, por lo que no se acredita el despliegue de la revisión nueva. El tiempo de conexión del pool es 10 s; el límite independiente de ejecución de la consulta permanece pendiente.

### Monitoreo externo y alertas

Herramienta seleccionada: Sentry Uptime (no UptimeRobot). Configuración prevista: GET al endpoint público anterior, intervalo de 5 minutos si está disponible en el plan y notificaciones al responsable por correo. Pendiente crear/verificar el monitor, recibir una alerta de prueba y comprobar recuperación sin provocar una caída de producción. Conservar evidencia fechada del panel y notificación.

## 2. Registros y errores

El chequeo de PostgreSQL registra un JSON con level, event=database.healthcheck.failed, timestamp y mensaje genérico, sin incluir el error crudo ni credenciales. Render es el lugar de consulta de registros del backend. Sentry será la plataforma de seguimiento de excepciones de Express y React; SDK, alertas e instrumentación pendientes. Antes de habilitar captura, excluir tokens, cookies, cabeceras de autorización, datos de familias, documentos y otros datos personales. No habilitar captura de sesiones con información privada. Verificar con errores sintéticos en un ambiente aislado.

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

Fecha de restauración: pendiente. Resultado: no comprobado. RPO/RTO: por definir con la institución.

## 5. Calidad y evidencias

- develop d9c4522: router en carpeta propia, cinco pruebas HTTP aisladas en backend/tests/health.test.ts.
- Validación local posterior aportada por el responsable: 7/7 pruebas del Quality Gate; 11 excepciones vigentes, 0 ciclos, 0 importaciones no resueltas; Architecture Quality Gate APROBADO. El comando encadenado alcanzó el gate; el conteo final de pruebas generales no se compartió explícitamente.
- Prueba pública del endpoint: 13/12/2026, 19:56 UTC, HTTP 200 y base conectada.
- Sentry, restauración, Web Vitals antes/después, PWA, revisión UX, reportes/embudo, notificación de negocio y aceptación de seis flujos requieren evidencia adicional. Verificar también metadatos y página 404. No declarar módulo completo hasta cerrar estos puntos.

## 6. Respuesta ante incidentes

Ante alerta, comprobar endpoint y registros de Render/Sentry, revisar Neon si falla la dependencia, registrar hora e impacto, aplicar corrección en develop y validar antes de desplegar. Confirmar recuperación con el monitor y documentar causa y acciones. No usar datos de producción para pruebas de fallo.

## 7. PWA y presentación web (develop)

Service worker público /sw.js registrado solo en compilaciones de producción y contexto seguro. Caché semilla-offline-v1 dedicada exclusivamente a /offline.html; navegaciones GET del mismo origen usan red primero, excluyendo /api. No se almacenan respuestas API ni expedientes en esta caché. Prueba aportada por el responsable el 13/12/2026: Vite preview localhost:4173, emulación Galaxy A55 360 × 800, DevTools Offline activo, worker #703 activated and is running y pantalla offline visible. Compilación previa al manifest: 2855 módulos, 408 ms de Vite, JS 1892.11 kB (gzip 573.21). Pendiente verificar contenido de Cache Storage y recuperación en línea.

Iconos PNG 192/512/180/32 derivados de logo-semilla-app.png, manifest standalone, favicon, Apple Touch Icon y metadatos Open Graph en develop. robots.txt desaconseja indexación de todas las rutas por privacidad institucional; no sustituye autorización. 404.html estático creado; pendiente comprobar código HTTP 404 real en Vercel. Pendiente compilación posterior, validación visual y tamaño de iconos, instalación física y despliegue. Los iconos generados usan PNG sin compresión DEFLATE efectiva; optimizar antes del cierre de rendimiento.
