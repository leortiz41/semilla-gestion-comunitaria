# Consolidación arquitectónica — Semilla

## Estado y alcance

La primera etapa intervino los 16 grupos funcionales principales del backend. En el punto de partida de esta segunda etapa, server.ts importa 24 routers directamente desde modules. Esto no demuestra por sí solo ausencia de ciclos, independencia del dominio ni conformidad integral con Clean Architecture.

La arquitectura vigente continúa siendo un monolito modular cliente-servidor por capas (ADR-006). La consolidación incorpora principios de inversión de dependencias de manera incremental, sin dividir el despliegue en microservicios.

## Auditoría reproducible

Desde backend, instalar una vez el analizador aislado (TypeScript 5.9.3), sin cambiar la versión del compilador principal:

```bash
npm ci --prefix tools/arquitectura
```

Después ejecutar:

```bash
npm run arquitectura:auditar
npm run arquitectura:auditar -- --out ../auditoria-arquitectura.json
```

El analizador recorre los archivos TypeScript del backend, frontend y pruebas; identifica importaciones y exportaciones mediante el AST de TypeScript. Los ciclos se calculan sobre dependencias de ejecución relativas resueltas, excluyendo importaciones exclusivamente de tipos. El informe JSON contiene conteos y ubicaciones.

Tras instalar la dependencia aislada, no requiere conexión a Neon ni R2, no lee archivos .env, no instala paquetes durante su ejecución y no modifica código. El parámetro --out escribe únicamente el informe indicado. No publicar el informe sin revisar su contenido.

### Límites de la auditoría

- Es una herramienta diagnóstica, no una prueba de conformidad integral.
- Las consultas SQL construidas dinámicamente o almacenadas en variables pueden no detectarse.
- Las referencias calculadas, alias no resueltos, archivos fuera del alcance y consumidores externos requieren revisión adicional. No eliminar un adaptador solo porque su conteo de consumidores sea cero.
- Las dependencias entre módulos y las importaciones no resueltas son candidatos a revisión, no necesariamente defectos. Los tipos compartidos pueden ser legítimos.
- El reporte no demuestra aislamiento de tenants, seguridad de sesiones, exactitud financiera ni funcionalidad de la interfaz.
- Los conteos reales quedarán establecidos después de ejecutar el comando en un checkout completo. La revisión remota inicial no sustituye esa ejecución.

## Orden de consolidación

1. Ejecutar compilación, pruebas y auditoría; registrar línea base.
2. Clasificar ciclos, SQL fuera de repositorios, dominios acoplados y dependencias legítimas. Priorizar seguridad, dinero y flujos principales.
3. Introducir puertos e interfaces donde faciliten pruebas y sustitución de infraestructura; iniciar con un módulo pequeño. Inyectar dependencias desde composición, evitar capas sin valor.
4. Unificar transacciones y adaptadores de infraestructura sin cambiar permisos, contratos HTTP, SQL ni semántica de commit/rollback.
5. Actualizar consumidores y pruebas antes de retirar adaptadores de compatibilidad. Confirmar imports estáticos, referencias dinámicas, scripts y CI.
6. Consolidar frontend por funcionalidad, separar servicios de API y reglas de presentación y revisar dependencias compartidas.
7. Ejecutar pruebas unitarias, integración y E2E de flujos principales sobre entornos de prueba. Verificar aislamiento entre organizaciones, permisos, dinero y regresiones.
8. Actualizar ADR-006 y documentación con arquitectura comprobada, riesgos y decisiones.
9. Revisar el diff y CI antes de cualquier integración a main. No mezclar producción sin validación y autorización.

## Criterios de cierre

- Compilación backend y frontend correctas.
- Suite de pruebas sin fallos y pruebas críticas de integración verificadas.
- Ciclos y violaciones de capas corregidos o excepciones justificadas por escrito.
- Adaptadores retirados únicamente con evidencia de ausencia de consumidores.
- Decisiones, dependencias y responsabilidades documentadas.
- Pull request revisado y CI verde.

## Registro inicial

Estado: herramienta de diagnóstico incorporada, línea base pendiente de ejecución en checkout completo. No se han efectuado cambios funcionales, migraciones ni despliegues en esta etapa.

## Retirada de adaptadores

Se retiraron 37 reexportaciones heredadas (26 routers y 11 servicios) después de actualizar los consumidores identificados en la auditoría. Expedientes reside en modules/comunidades, almacenamiento R2 en infrastructure/storage y credenciales temporales en shared/credenciales. Los contratos HTTP y las reglas de negocio se mantienen. Se añadió una prueba que impide reintroducir las carpetas globales routes y services. Validación de compilación, suite y auditoría posterior pendiente en un checkout completo.
