# Semana 8 — App protegida: Semilla
Fecha: 6 de diciembre de 2026. Alcance: React/Vite, Express/TypeScript, PostgreSQL/Neon, Cloudflare R2, Vercel y Render. Revisión de código en develop; no equivale a auditoría independiente ni a pruebas en producción.

## 1. Cinco amenazas revisadas

| Amenaza | Hallazgo y controles existentes | Corrección o refuerzo semana 8 | Evidencia y riesgo residual |
|---|---|---|---|
| Inyección | Repositorios parametrizados con $1, $2 y argumentos; validadores de UUID, fechas, importes, estados y filtros. Ejemplo: auth.repository.ts busca correo con LOWER($1); auditoría construye fragmentos SQL fijos y parámetros separados. | Pruebas negativas de filtros de auditoría y fórmulas CSV; respuestas genéricas a JSON inválido. | seguridad-semana8.test.ts; pruebas de repositorios y dominio. No constituye análisis exhaustivo de todas las consultas ni prueba de penetración. |
| Datos sensibles expuestos | scrypt con salt, hash de refresh token, cookie HttpOnly/Secure en producción, JWT firmado de corta duración, evidencias privadas y redacción de campos de auditoría. El JWT firmado no cifra su contenido. | Cache-Control no-store para autenticación; política de privacidad pública; errores HTTP sin stack al cliente. | Revisar HTTPS, configuración real de R2, ausencia de datos personales en logs y exportaciones, consentimiento y conservación. No afirmar cifrado en reposo sin evidencia del proveedor. |
| Control de acceso roto | Middleware valida JWT y consulta estado, roles y permisos vigentes; organización obtenida de sesión; restricciones por tenant en repositorios; portal de donantes limitado. | Pruebas de regresión de inyección y permisos se mantienen; rechazo de POST de autenticación desde origen no autorizado. | autorizacion-regresion.test.ts, plataforma-aislamiento-multitenant-integration.test.ts, avances-actividad.test.ts, pagos-roles-solicitudes.test.ts. Falta verificar todos los flujos en producción. |
| Configuración insegura | Helmet, límite JSON 1 MB y archivos 10 MB, .gitignore excluye .env y claves. CORS antes reflejaba cualquier origen si faltaba FRONTEND_URL. | Lista cerrada de orígenes, HTTPS obligatorio para orígenes configurados en producción, rechazo de orígenes no autorizados en POST auth, errores 400/413 genéricos. | Pruebas de origenes.ts; comprobar FRONTEND_URL, NODE_ENV, cabeceras reales y proxy en Render. Sin Origin se admiten clientes no navegador; CORS no sustituye autenticación. |
| Componentes vulnerables | Dependencias npm con lockfiles, pipeline previo de build/pruebas. Documentación semana 7 identifica deuda de sincronización de lockfile frontend. | npm audit --audit-level=critical en ambos jobs del workflow existente. | Auditorías locales de backend y frontend reportaron cero vulnerabilidades; workflow #622 aprobado con npm ci en ambos módulos; el control falla ante críticas conocidas por el registro. No garantiza ausencia de vulnerabilidades desconocidas. |

## 2. Carga de archivos y entradas

- Pagos: evidencias-pago.domain.ts verifica tipo permitido, firma PDF/JPEG/PNG, tamaño no vacío y máximo 10 MiB. El servicio valida organización, estado del desembolso, clave privada, consistencia de MIME/tamaño y existencia del objeto; descarga como adjunto con nosniff y no-store.
- Proyectos: subida proxy valida UUID, MIME JPEG/PNG/WebP, firma, tamaño, título, autor y estado; claves acotadas por organización/proyecto/avance. El flujo alternativo de URL firmada comprueba prefijo, estado, tamaño y MIME en almacenamiento; revisar validación de bytes equivalente en ese flujo.
- Perfil y logo: validación de base64, firma, formato y límites; no SVG.
- Documentos familiares: el módulo consultado permite listar, descargar temporalmente y revisar; no se acredita carga completa de expediente familiar sin evidencia adicional.
- La firma de archivo no es análisis antivirus ni prueba de inocuidad de un PDF. Queda pendiente evaluar escaneo de contenido, cuotas y limpieza de objetos huérfanos.

## 3. Secretos y despliegue

Variables reales únicamente en Render/entorno local privado; VITE_API_URL es configuración pública, nunca colocar secretos en variables VITE_. Mantener .env.example con marcadores. Confirmar archivos rastreados y revisar historial con escáner de secretos; si se detecta exposición, revocar/rotar y coordinar limpieza. El token LEARN-CAP-4EC8DB14 es identificador académico público, no credencial. Verificar NODE_ENV=production, FRONTEND_URL=https://semilla-gestion-comunitaria.vercel.app (agregar únicamente orígenes autorizados), JWT_SECRET y DATABASE_URL con TLS, R2 privado y HTTPS. No imprimir valores reales en evidencias.

## 4. Auditoría y privacidad

El router /api/auditoria exige ADMINISTRADOR o COORDINADOR y auditoria.ver, expone resumen, eventos y CSV; la consulta filtra organización. La aplicación incluye PaginaAuditoria y redacción de campos sensibles. Política disponible en frontend/public/privacidad.html, enlazada desde el pie. Requiere revisión institucional de contacto, plazos, autorizaciones y tratamiento de menores. Verificar publicación real y acceso al módulo después del despliegue.

## 5. Cinco flujos de aceptación y cobertura automatizada

| Flujo | Cobertura existente | Aceptación pendiente |
|---|---|---|
| 1. Cuentas, sesión y autorización | flujos-restantes-semana8.test.ts: login, renovación, contraseña, permisos y logout; arquitectura-auth.test.ts: rechazo HTTP sin token | Crear cuenta de prueba, ingresar, cambiar contraseña, revocar permiso, verificar auditoría. |
| 2. Proyectos: planificación, avance, revisión y resultado | avances-actividad.test.ts: HU-12 E2E API con PGlite; pruebas de planificación/cierre | Ejecutar con dos usuarios de prueba y evidencias autorizadas; comprobar resultado. |
| 3. Pagos: solicitud, aprobación, abono, evidencia y confirmación | pagos-flujo-semana8.test.ts: router real, PGlite, almacenamiento aislado, saldo, auditoría y permisos | Verificar R2 real y recorrido autorizado en producción. |
| 4. Comunidades y familias: expediente, integrantes y asignación a brigada | flujos-restantes-semana8.test.ts: expediente, integrante, escolaridad, evaluación y asignación | Verificar recorrido en producción; no presentar selección/entrega documental como completada. |
| 5. Donantes: asignación de acceso, proyecto y evidencias visibles | flujos-restantes-semana8.test.ts: ficha, brigada, cuenta, asignación, publicación y revocación | Verificar portal y privacidad en producción. |

Los cinco recorridos cuentan con cobertura HTTP y persistencia aislada; no son pruebas del navegador ni de producción. El almacenamiento de pagos es simulado y algunas relaciones se preparan directamente en SQL. Ejecutar pruebas automatizadas con datos descartables y sin Neon/R2 de producción. Para aceptación productiva usar cuentas y registros de prueba autorizados, sin datos reales de beneficiarios ni pagos reales; guardar versión, fecha, actor/rol, entradas, resultado esperado/real y evidencia anonimizada. Registrar rutas o capturas de cada flujo, Actions en verde sobre commit fusionado y comprobación de token y privacidad.

## 6. Comprobaciones reproducibles

Desde raíz: backend npm ci, npm run build, npm run test:expedientes, npm run arquitectura:auditar, npm audit --audit-level=critical; frontend npm ci, npm run build, npm audit --audit-level=critical. Revisar también vulnerabilidades altas/moderadas; no ejecutar npm audit fix --force indiscriminadamente.

Comprobar en producción tras PR y despliegue:
- curl -fsS https://semilla-gestion-comunitaria.vercel.app/verificacion.txt
- curl -fsSI https://semilla-gestion-comunitaria.vercel.app/privacidad.html
- curl -fsSI https://semilla-api.onrender.com/api/health
- Verificar cabeceras CORS con origen autorizado y otro no autorizado, y 403 en POST auth de origen no autorizado, sin credenciales.
- Revisar cinco flujos, protección de main, CI y release semana-8.

Estado: cinco recorridos automatizados y CI aprobados en develop. Pendientes: escaneo de secretos, configuración efectiva, aceptación productiva y release. No se certifica ausencia absoluta de vulnerabilidades.

## Evidencia de corrección de dependencias — 6 de diciembre de 2026
La auditoría local del backend detectó una vulnerabilidad crítica en cross-spawn 7.0.6 (avisos GHSA-ghv9-86vm-4v8m, GHSA-m6qr-m48x-3xhh y GHSA-w3gc-668g-rf8f). Cadena: prisma 7.10.1 → @prisma/dev 0.24.17 → foreground-child 3.3.1 → cross-spawn. Se ejecutó npm audit fix sin --force; npm ls cross-spawn confirmó 7.1.2 y npm audit informó found 0 vulnerabilities. El frontend compiló y su npm audit también informó found 0 vulnerabilities. La actualización del lockfile backend fue publicada en develop mediante el commit 84ea389. Evidencia: salida de terminal compartida por el responsable. El lockfile frontend quedó sincronizado en c4b34ca, integrado en 72bdeb1. CI reproducible aprobado en 015e567. Pendiente verificar producción. Las migraciones 040 y 041 modificadas localmente no forman parte de este commit.

## Evidencia de CI
- [Ejecución #621](https://github.com/leortiz41/semilla-gestion-comunitaria/actions/runs/47641795518): commit 2181dce, corrección de prueba de arquitectura Auth y verificación HTTP adicional.
- [Ejecución #622](https://github.com/leortiz41/semilla-gestion-comunitaria/actions/runs/47642043295): commit 015e567, instalación reproducible con npm ci en frontend y backend, compilación, pruebas y auditoría crítica aprobadas.

## Auditoría de secretos — 6 de diciembre de 2026
- Gitleaks git: 1,508 commits, aproximadamente 3.80 MB, siete alertas generic-api-key. Se revisaron los siete archivos en sus commits originales, sin publicar valores.
- Seis alertas corresponden a datos de prueba: flujos-restantes-semana8.test.ts (13d1868), arquitectura-inicializacion-plataforma.test.ts (4b65542), pagos-roles-solicitudes.test.ts (26a6de6), plataforma-aislamiento-multitenant-integration.test.ts (16abf81), autorizacion-regresion.test.ts (37eca3c) y avances-actividad.test.ts (33be9d6). Son candidatos justificados a falsos positivos por su uso en fixtures y pruebas aisladas.
- La séptima alerta corresponde a una contraseña de ejemplo en backend/SECURITY.md (475bb7f); ya no está en develop. Pendiente confirmar con el responsable que nunca se utilizó como credencial real o que fue rotada. No se ha suprimido ninguna alerta ni reescrito el historial.
- git check-ignore -v backend/.env confirma exclusión por .gitignore línea 19; git ls-files -- backend/.env y git log --all --oneline -- backend/.env no devolvieron resultados. Esto acredita el estado de los refs locales consultados, no una garantía de ausencia de secretos en cualquier ruta o copia remota.
- Gitleaks dir detecta variables sensibles en el .env local ignorado; no confundir almacenamiento local con publicación. Proteger el archivo y no compartir su contenido. Pendiente confirmar no reutilización de ejemplos, revisar nombres sensibles rastreados en todo el repositorio y repetir escaneo final.
