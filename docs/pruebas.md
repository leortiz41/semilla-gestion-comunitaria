# Estrategia de pruebas — Semilla (semana 7)

**Versión del plan:** 28 de noviembre de 2026.  
**Arquitectura:** cliente React/Vite, API Express/TypeScript, PostgreSQL/Neon; ejecución aislada de pruebas con PGlite.  
**Alcance:** reglas de negocio, permisos por organización, dinero y flujos centrales.  
**Principio:** una compilación exitosa no sustituye una prueba de comportamiento; los resultados y aprobaciones se sustentan con evidencia reproducible.

## 1. Priorización basada en riesgo

Se priorizan las áreas cuyo fallo produciría accesos indebidos, pérdida de integridad, errores monetarios o interrupción de la operación.

| Foco | Riesgo principal | Unitarias | Integración | Extremo a extremo (E2E) |
|---|---|---|---|---|
| Reglas de negocio | Transiciones inválidas, autoaprobación, estados inconsistentes, metas excedidas | Invariantes de dominio: estados, cálculo de progreso, último administrador, requisitos de revisión | Persistencia transaccional de avances/estados con rollback y auditoría | Registro → envío → revisión → resultado validado en interfaz o mediante API real |
| Permisos y multitenant | Leer o modificar datos ajenos; JWT obsoleto; escalada de privilegios | Combinaciones de roles y permisos, protección de cuenta global | PGlite con dos organizaciones, restricciones individuales/por rol, autorización vigente | Token de usuario A → consulta autorizada → bloqueo al retirar permiso → acceso de B intacto |
| Dinero | Sobrepresupuesto, sobrepago, importe inválido, confirmación indebida | Importes positivos y de dos decimales; saldos y límites comparados en centavos | `NUMERIC` de PostgreSQL, sumatoria de abonos, verificación de saldo y estado | Solicitud → aprobación por otro usuario → abono → confirmación por otro usuario → saldo y auditoría |
| Flujo central | Operación incompleta pese a pruebas aisladas | Validaciones de formularios y reglas | Servicios, PostgreSQL y HTTP conectados | Recorrido completo con actores distintos, respuestas y persistencia verificables |

**Datos esperados determinados independientemente del código:** para una solicitud aprobada de L 2,710.00, un abono confirmado de L 2,000.00 deja L 710.00; confirmar L 710.00 completa la solicitud; L 710.01 debe rechazarse. Un presupuesto de L 1,000.00 con L 900.00 comprometidos admite L 100.00, pero rechaza L 100.01.

## 2. Niveles, ejecución y criterios de aprobación

**Unitarias.** Probar reglas puras sin conexión a red ni base externa; nombrar la prueba con el criterio observable y usar casos límite positivos y negativos. Archivo principal nuevo: `backend/tests/calidad-dinero-semana7.test.ts`; permanecen las pruebas del dominio de proyectos y de cuentas.

**Integración.** Ejecutar SQL y transacciones sobre PostgreSQL embebido (PGlite) con datos descartables; cubrir restricciones por tenant, sumatorias de pagos, auditoría y rollback. La prueba monetaria de semana 7 usa tablas mínimas de `NUMERIC(14,2)` para verificar cálculos SQL sin afirmar cobertura del router financiero real. La integración multitenant existente es `backend/tests/plataforma-aislamiento-multitenant-integration.test.ts` e incluye migraciones reales de permisos.

**E2E del flujo central de Proyectos a nivel API.** `backend/tests/avances-actividad.test.ts` monta el router real de actividades de Proyectos en un servidor Express temporal con PGlite y credenciales de usuarios. La prueba `HU-12: conserva avances legados y audita estados, permisos, resultados e aislamiento` recorre el registro de avances, envío a revisión, validación/devolución con un revisor distinto, corrección, control de metas, lectura de resultados y aislamiento entre organizaciones. Su ejecución se incluye en `npm run test:expedientes`. Esta prueba cubre el flujo central **de extremo a extremo a nivel API y persistencia**, no la interacción gráfica del navegador. Como cobertura complementaria, `backend/tests/autorizacion-regresion.test.ts` y `backend/tests/plataforma-aislamiento-multitenant-integration.test.ts` prueban autorización HTTP y aislamiento. En semana 8 se incorporó el E2E financiero en pagos-flujo-semana8.test.ts y los recorridos de usuarios, familias y donantes en flujos-restantes-semana8.test.ts.

**Calidad en CI.** `.github/workflows/calidad-semana-7.yml` se dispara sin filtros para cada `push` y `pull_request`. El backend ejecuta `npm ci`, compilación y pruebas. El lockfile frontend fue sincronizado y ambos jobs utilizan `npm ci`; desde semana 8 ejecutan además `npm audit --audit-level=critical`. La ejecución #622 del commit 015e567 finalizó correctamente. Los workflows históricos con filtros continúan disponibles. No incluir credenciales de producción en pruebas. No usar Neon Production, Render Production ni R2 privado para pruebas destructivas.

### Comandos reproducibles

```bash
cd backend
npm ci
npm run build
npm run test:expedientes
cd ../frontend
npm ci
npm run build
```

Para ejecutar solo la batería de dinero:

```bash
cd backend
node --import tsx --test tests/calidad-dinero-semana7.test.ts
```

## 3. Tercer flujo: pagos administrativos

**Cobertura funcional existente en `develop`:** contrato de personal, solicitud de pago, revisión con presupuesto y reglas por rol, registro de abono, confirmación documentada, auditoría y restricciones de organización. Referencia: `backend/src/modules/pagos/pagos-operaciones.routes.ts` y `docs/modulo-pagos-proveedores-contratistas.md`.

**Políticas obligatorias antes de presentar el flujo como completo en producción:**

1. Aislar y verificar en pruebas de integración con el router real a dos organizaciones; rechazo de beneficiario/proyecto ajenos.
2. Verificar presupuesto disponible y suma de solicitudes ya aprobadas; permitir autorrevisión administrativa según la política vigente y bloquearla para coordinación.
3. Impedir registrar o confirmar abonos que excedan el saldo autorizado, incluso ante concurrencia; validar que solo los abonos confirmados afecten el desembolso.
4. Comprobar auditoría y rollback al simular fallos; validar permisos de roles y doble confirmación.
5. Ejecutar prueba E2E de solicitud → aprobación → registro → confirmación → lectura final, con actores distintos.
6. Revisar requisitos pendientes de comprobantes y privacidad R2 antes de producción.
7. Fusionar mediante PR revisado hacia `main` y verificar despliegue de frontend y backend; no confundir build en `develop` con publicación productiva.

**Estado actual (semana 8):** E2E HTTP incorporado con almacenamiento simulado y migraciones reales en PGlite. CI aprobado. Pendientes: aceptación productiva, verificación R2 y pruebas específicas de concurrencia; no demuestra autorización bancaria real.

## 4. Protecciones de rama y evidencia

El workflow por sí solo **no protege `main`**. En GitHub, configurar Rulesets o Branch protection para `main`: exigir PR antes de fusionar, revisiones según política, checks obligatorios de `Semana 7 - backend y pruebas` y `Semana 7 - frontend`, bloquear pushes directos y evitar bypass no autorizado. Verificar en Settings → Rules → Rulesets o Branches. Registrar enlace/captura del estado de reglas y de un PR cuyo merge quedó condicionado a checks. La protección no debe afirmarse sin verificación de configuración.

**Evidencias mínimas por entrega:** enlaces a commits, PR revisado/merge, ejecución de Actions en verde sobre el commit fusionado, pruebas E2E con resultados, despliegue productivo comprobado, tag y release publicados. Mantener fecha, ambiente, versión, responsable, entrada, resultado esperado y real.

## 5. Criterios de cierre y límites

- **Cumplido parcialmente:** estrategia documentada, pruebas unitarias y de integración monetarias, integración de autorización real y workflow por cada evento.
- **Pendiente de verificación:** protección efectiva de `main`, PR fusionado y despliegue de los cinco recorridos en producción, releases académicos y revisión de secretos. El flujo central de Proyectos tiene E2E a nivel API con PostgreSQL embebido.
- Nunca insertar datos de prueba en Neon Production. No generar una versión/release basada en `develop` y presentarla como despliegue de `main`.

## 6. Evidencia semana 8
[CI #622](https://github.com/leortiz41/semilla-gestion-comunitaria/actions/runs/47642043295) aprobado. Las pruebas HTTP ejercitan routers reales y PostgreSQL embebido; no sustituyen pruebas de interfaz, almacenamiento real ni aceptación productiva. Ver [seguridad.md](seguridad.md) y [bitácora](bitacora/semana-8.md).
