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
El reporte local de Proyectos registró 239 pruebas aprobadas, cero fallos, seis controladores con pool, cero ciclos y cero imports no resueltos (commit f03bc4e). Se implementaron después los seis controladores de Usuarios y cinco pruebas adicionales (994c5bc); su validación final y la de semana 8 todavía requieren nueva ejecución. Total esperado tras los seis tests de seguridad: 250, no confirmado.

## Pendientes de cierre
- Ejecutar build y pruebas, auditorías npm de frontend/backend y comprobación de secretos rastreados e historial.
- Resolver discrepancias del lockfile si persisten.
- Completar pruebas E2E faltantes y verificar los cinco flujos en producción con datos de prueba autorizados.
- Revisar texto de privacidad con la organización y confirmar publicación.
- Verificar configuración de Render/Vercel, cabeceras, R2 privado, token y política pública.
- PR hacia main con checks aprobados, despliegue y release semana-8 sobre versión verificada.

## Aprendizaje
El aislamiento multitenant, la defensa en profundidad, la validación de archivos y la seguridad de dependencias requieren evidencia reproducible. La auditoría estática no sustituye pruebas de comportamiento ni confirma la seguridad de producción.

## Decisión
Mantener develop como integración hasta validar los cambios. No declarar cumplimiento completo de requisitos sin evidencias.
