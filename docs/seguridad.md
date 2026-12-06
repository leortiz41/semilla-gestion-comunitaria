# Semana 8 — App protegida: Semilla
Fecha: 6 de diciembre de 2026. Alcance: React/Vite, Express/TypeScript, PostgreSQL/Neon, Cloudflare R2, Vercel y Render. Revisión de código en develop; no equivale a auditoría independiente ni a pruebas en producción.

## 1. Cinco amenazas revisadas

| Amenaza | Hallazgo y controles existentes | Corrección o refuerzo semana 8 | Evidencia y riesgo residual |
|---|---|---|---|
| Inyección | Repositorios parametrizados con $1, $2 y argumentos; validadores de UUID, fechas, importes, estados y filtros. Ejemplo: auth.repository.ts busca correo con LOWER($1); auditoría construye fragmentos SQL fijos y parámetros separados. | Pruebas negativas de filtros de auditoría y fórmulas CSV; respuestas genéricas a JSON inválido. | seguridad-semana8.test.ts; pruebas de repositorios y dominio. No constituye análisis exhaustivo de todas las consultas ni prueba de penetración. |
| Datos sensibles expuestos | scrypt con salt, hash de refresh token, cookie HttpOnly/Secure en producción, JWT firmado de corta duración, evidencias privadas y redacción de campos de auditoría. El JWT firmado no cifra su contenido. | Cache-Control no-store para autenticación; política de privacidad pública; errores HTTP sin stack al cliente. | Revisar HTTPS, configuración real de R2, ausencia de datos personales en logs y exportaciones, consentimiento y conservación. No afirmar cifrado en reposo sin evidencia del proveedor. |
| Control de acceso roto | Middleware valida JWT y consulta estado, roles y permisos vigentes; organización obtenida de sesión; restricciones por tenant en repositorios; portal de donantes limitado. | Pruebas de regresión de inyección y permisos se mantienen; rechazo de POST de autenticación desde origen no autorizado. | autorizacion-regresion.test.ts, plataforma-aislamiento-multitenant-integration.test.ts, avances-actividad.test.ts, pagos-roles-solicitudes.test.ts. Falta verificar todos los flujos en producción. |
| Configuración insegura | Helmet, límite JSON 1 MB y archivos 10 MB, .gitignore excluye .env y claves. CORS antes reflejaba cualquier origen si faltaba FRONTEND_URL. | Lista cerrada de orígenes, HTTPS obligatorio para orígenes configurados en producción, rechazo de orígenes no autorizados en POST auth, errores 400/413 genéricos. | Pruebas de origenes.ts; comprobar FRONTEND_URL, NODE_ENV, cabeceras reales y proxy en Render. Sin Origin se admiten clientes no navegador; CORS no sustituye autenticación. |
| Componentes vulnerables | Dependencias npm con lockfiles, pipeline previo de build/pruebas. Documentación semana 7 identifica deuda de sincronización de lockfile frontend. | npm audit --audit-level=critical en ambos jobs del workflow existente. | Pendiente ejecutar auditoría real y registrar conteos; el control falla ante críticas conocidas por el registro. No garantiza ausencia de vulnerabilidades desconocidas. |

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

## 5. Cinco flujos de aceptación (propuesta a validar con el plan académico)

| Flujo | Cobertura existente | Aceptación pendiente |
|---|---|---|
| 1. Cuentas, sesión y autorización | autorizacion-regresion.test.ts, credenciales-temporales.test.ts, integración multitenant | Crear cuenta de prueba, ingresar, cambiar contraseña, revocar permiso, verificar auditoría. |
| 2. Proyectos: planificación, avance, revisión y resultado | avances-actividad.test.ts: HU-12 E2E API con PGlite; pruebas de planificación/cierre | Ejecutar con dos usuarios de prueba y evidencias autorizadas; comprobar resultado. |
| 3. Pagos: solicitud, aprobación, abono, evidencia y confirmación | pruebas financieras, pagos-roles-solicitudes.test.ts, inyección de controladores | Falta E2E real del router completo con almacenamiento simulado/aislado; verificar saldo y auditoría. |
| 4. Comunidades y familias: expediente, integrantes y asignación a brigada | familias-modular.test.ts, integrantes-familia-validacion.test.ts, asignaciones-familias-modular.test.ts | Falta acreditar E2E integral; no presentar selección/entrega documental como completada. |
| 5. Donantes: asignación de acceso, proyecto y evidencias visibles | accesos-donantes.test.ts, portal-donantes.test.ts, pruebas de brigadas | Falta acreditar E2E integral y bloqueo de otro tenant desde portal. |

Las pruebas parciales no equivalen a cinco E2E completos. Ejecutar pruebas automatizadas con datos descartables y sin Neon/R2 de producción. Para aceptación productiva usar cuentas y registros de prueba autorizados, sin datos reales de beneficiarios ni pagos reales; guardar versión, fecha, actor/rol, entradas, resultado esperado/real y evidencia anonimizada. Registrar rutas o capturas de cada flujo, Actions en verde sobre commit fusionado y comprobación de token y privacidad.

## 6. Comprobaciones reproducibles

Desde raíz: backend npm ci, npm run build, npm run test:expedientes, npm run arquitectura:auditar, npm audit --audit-level=critical; frontend npm ci (si falla por lockfile, sincronizar y versionar), npm run build, npm audit --audit-level=critical. Revisar también vulnerabilidades altas/moderadas; no ejecutar npm audit fix --force indiscriminadamente.

Comprobar en producción tras PR y despliegue:
- curl -fsS https://semilla-gestion-comunitaria.vercel.app/verificacion.txt
- curl -fsSI https://semilla-gestion-comunitaria.vercel.app/privacidad.html
- curl -fsSI https://semilla-api.onrender.com/api/health
- Verificar cabeceras CORS con origen autorizado y otro no autorizado, y 403 en POST auth de origen no autorizado, sin credenciales.
- Revisar cinco flujos, protección de main, CI y release semana-8.

Estado: implementación parcial en develop; no se certifica producción, ausencia de vulnerabilidades críticas, cinco E2E completos ni release hasta contar con evidencia.

## Evidencia de corrección de dependencias — 6 de diciembre de 2026
La auditoría local del backend detectó una vulnerabilidad crítica en cross-spawn 7.0.6 (avisos GHSA-ghv9-86vm-4v8m, GHSA-m6qr-m48x-3xhh y GHSA-w3gc-668g-rf8f). Cadena: prisma 7.10.1 → @prisma/dev 0.24.17 → foreground-child 3.3.1 → cross-spawn. Se ejecutó npm audit fix sin --force; npm ls cross-spawn confirmó 7.1.2 y npm audit informó found 0 vulnerabilities. El frontend compiló y su npm audit también informó found 0 vulnerabilities. La actualización del lockfile backend fue publicada en develop mediante el commit 84ea389. Evidencia: salida de terminal compartida por el responsable. Pendientes: comprobar CI sobre la versión actual, sincronizar y validar lockfile frontend, ejecutar pruebas finales y verificar producción. Las migraciones 040 y 041 modificadas localmente no forman parte de este commit.
