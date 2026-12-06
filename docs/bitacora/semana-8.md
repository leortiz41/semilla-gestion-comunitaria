# Bitácora — Semana 8: App protegida
**Fecha:** 6 de diciembre de 2026  
**Proyecto:** Semilla — Gestión Comunitaria  
**Responsable:** Milton Leonel Ortiz Baca  
**Rama de trabajo:** develop

## Objetivo
Revisar cinco amenazas, reforzar seguridad sin duplicar controles y preparar la entrega verificable.

## Trabajo realizado
- Revisión de autenticación, permisos multitenant, repositorios, carga de evidencias, configuración y pipeline.
- CORS cerrado por defecto y validación de origen en POST de autenticación; manejo genérico de errores HTTP y no-store.
- Política de privacidad pública y enlace desde pie de aplicación.
- Token de propiedad publicado en el código del frontend como archivo y meta tag.
- Seis pruebas adicionales de seguridad y auditoría npm en pipeline.
- Documento [seguridad.md](../seguridad.md) con hallazgos, controles, limitaciones y cinco flujos propuestos para aceptación.

## Evidencia anterior confirmada
El reporte local de Proyectos registró 239 pruebas aprobadas, cero fallos, seis controladores con pool, cero ciclos y cero imports no resueltos (commit f03bc4e). Se implementaron después los seis controladores de Usuarios y cinco pruebas adicionales (994c5bc); su validación final y la de semana 8 todavía requieren nueva ejecución. La ejecución local posterior confirmó 250 pruebas aprobadas, cero fallos, cero controladores con pool, cero ciclos y cero imports no resueltos (72bdeb1).

## Pendientes de cierre
- Completar comprobación de secretos rastreados e historial.
- Verificar los cinco flujos en producción con registros de prueba autorizados.
- Revisar texto de privacidad con la organización y confirmar publicación.
- Verificar configuración de Render/Vercel, cabeceras, R2 privado, token y política pública.
- PR hacia main con checks aprobados, despliegue y release semana-8 sobre versión verificada.

## Aprendizaje
El aislamiento multitenant, la defensa en profundidad, la validación de archivos y la seguridad de dependencias requieren evidencia reproducible. La auditoría estática no sustituye pruebas de comportamiento ni confirma la seguridad de producción.

## Decisión
Mantener develop como integración hasta validar los cambios. No declarar cumplimiento completo de requisitos sin evidencias.

## Evidencia de corrección de dependencias — 6 de diciembre de 2026
La auditoría local del backend detectó una vulnerabilidad crítica en cross-spawn 7.0.6 (avisos GHSA-ghv9-86vm-4v8m, GHSA-m6qr-m48x-3xhh y GHSA-w3gc-668g-rf8f). Cadena: prisma 7.10.1 → @prisma/dev 0.24.17 → foreground-child 3.3.1 → cross-spawn. Se ejecutó npm audit fix sin --force; npm ls cross-spawn confirmó 7.1.2 y npm audit informó found 0 vulnerabilities. El frontend compiló y su npm audit también informó found 0 vulnerabilities. La actualización del lockfile backend fue publicada en develop mediante el commit 84ea389. Evidencia: salida de terminal compartida por el responsable. Lockfile frontend sincronizado en c4b34ca e integrado en 72bdeb1. Pendiente verificar producción. Las migraciones 040 y 041 modificadas localmente no forman parte de este commit.

## Consolidación de calidad
- 1cb9138: flujo financiero HTTP con PGlite y almacenamiento aislado.
- 13d1868: recorridos HTTP de usuarios, familias y donantes; la ejecución local reportó 254 de 255 pruebas aprobadas y una aserción estática Auth obsoleta.
- 2181dce: actualización de aserción estática y prueba HTTP adicional de rutas protegidas sin token. El responsable confirmó ejecución local correcta, sin compartir el nuevo conteo exacto. [CI #621 aprobado](https://github.com/leortiz41/semilla-gestion-comunitaria/actions/runs/47641795518).
- 015e567: npm ci en frontend; [CI #622 aprobado](https://github.com/leortiz41/semilla-gestion-comunitaria/actions/runs/47642043295). Meta esperada de pruebas: 256; conteo definitivo pendiente de evidencia explícita.
- Las pruebas no utilizan Neon ni R2 productivo; no acreditan por sí solas aceptación en producción. Selección definitiva de familias sigue bloqueada por validación documental pendiente.

## Auditoría Gitleaks
El responsable ejecutó Gitleaks sobre 1,508 commits (3.80 MB): siete alertas generic-api-key. Se revisaron los siete commits: seis contienen fixtures de pruebas y uno una contraseña de ejemplo histórica de backend/SECURITY.md, ausente en develop. backend/.env está ignorado, no rastreado y sin historial en los refs locales consultados. Pendiente confirmar que el ejemplo nunca fue utilizado en una cuenta real o que se rotó; revisar nombres sensibles rastreados y repetir escaneo final. No se imprimieron secretos ni se modificó el historial. Detalles en [seguridad.md](../seguridad.md).
