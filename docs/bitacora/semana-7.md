# Bitácora técnica — Semana 7

**Proyecto:** Semilla — Recursos que generan desarrollo  
**Periodo de referencia:** 23–28 de noviembre de 2026  
**Tema:** Calidad comprobable por riesgo, automatización de pruebas y preparación del tercer flujo.  
**Rama de trabajo:** `develop`  
**Estado de entrega:** Parcial, sujeta a revisión de PR y publicación del release.

## 1. Objetivo técnico

Establecer una estrategia verificable de calidad para cuatro focos de riesgo (reglas de negocio, permisos, dinero y flujo central), ejecutar pruebas unitarias/de integración y un recorrido completo HTTP del núcleo de Proyectos, automatizar validaciones en cada push y PR, y preparar las condiciones para integrar un tercer flujo funcional en producción.

## 2. Trabajo realizado y evidencia

| Área | Implementación y alcance | Evidencia |
|---|---|---|
| Estrategia de pruebas | Matriz riesgo × nivel, casos límite, resultados esperados independientes, comandos y criterios de aceptación | [docs/pruebas.md](../pruebas.md) |
| Reglas de negocio | Pruebas existentes para estados y avances HU-12, protección del último administrador, idempotencia y RBAC | `backend/tests/avances-actividad.test.ts`, `plataforma-estado-cuentas-dominio.test.ts` |
| Permisos multitenant | PGlite y HTTP con organizaciones A/B; JWT falsificado no concede superadmin y las restricciones de A no modifican B | `backend/tests/plataforma-aislamiento-multitenant-integration.test.ts` |
| Dinero — unitarias | Importes positivos con dos decimales, presupuesto disponible, saldo, sobrepago y cierre del monto autorizado | `backend/tests/calidad-dinero-semana7.test.ts` |
| Dinero — integración | Suma de `NUMERIC(14,2)` en PostgreSQL embebido y comparación en centavos | `backend/tests/calidad-dinero-semana7.test.ts` |
| Reglas monetarias en ruta | `pagos-operaciones.routes.ts` reutiliza invariantes puras de `domain/controles-financieros.ts` para validar importes, aprobar solicitudes y controlar abonos | `backend/src/domain/controles-financieros.ts` |
| Flujo central de extremo a extremo a nivel API | Servidor Express, router real de actividades, PGlite y JWT: registrar avance, enviarlo, revisarlo, validar/devolver, corregir, verificar resultados y tenant | `backend/tests/avances-actividad.test.ts` |
| CI | Workflow nuevo sin filtros de rama/ruta en `push`, `pull_request` y ejecución manual: compilación y pruebas backend, build frontend | `.github/workflows/calidad-semana-7.yml` |

Los valores monetarios de prueba se determinan previamente: autorización L 2,710.00 menos abono confirmado L 2,000.00 implica saldo L 710.00; un nuevo abono L 710.01 se rechaza. No se utilizó la fórmula del código como fuente del resultado esperado.

## 3. Evidencia de ejecución automática

- Workflow histórico de backend: [GitHub Actions](https://github.com/leortiz41/semilla-gestion-comunitaria/actions/workflows/backend-ci.yml).
- Workflow histórico del frontend: [GitHub Actions](https://github.com/leortiz41/semilla-gestion-comunitaria/actions/workflows/frontend-ci.yml).
- Workflow de calidad de semana 7: [GitHub Actions](https://github.com/leortiz41/semilla-gestion-comunitaria/actions/workflows/calidad-semana-7.yml).
- El primer intento del workflow nuevo identificó un desajuste entre `frontend/package.json` y `frontend/package-lock.json` para Tiptap: `npm ci` falló en frontend. Se adoptó temporalmente `npm install --no-audit --no-fund`, como el workflow histórico; la sincronización del lockfile queda pendiente.
- **CI del commit `9a4d302` aprobado:** [Calidad verificable - Semana 7 #12](https://github.com/leortiz41/semilla-gestion-comunitaria/actions/runs/46217090671) (backend y frontend), [backend #1075](https://github.com/leortiz41/semilla-gestion-comunitaria/actions/runs/46217090705), [frontend #767](https://github.com/leortiz41/semilla-gestion-comunitaria/actions/runs/46217090727) y Vercel correcto. Estas comprobaciones son de `develop`; no acreditan publicación de Pagos en `main`.

## 4. Tercer flujo: Pagos administrativos

Se identifica como candidato el flujo de **solicitud de pago → revisión/autorización presupuestaria → registro de abono → confirmación por usuario diferente → lectura de saldo y auditoría**.

**Implementado en `develop`:** endpoints de contratos, solicitudes, revisión, abonos y confirmaciones; filtros por organización, permisos `pagos.ver`/`pagos.gestionar`, bloqueo de autoaprobación, control presupuestario y auditoría. Las pruebas monetarias incorporadas refuerzan sus reglas, sin probar aún el router completo de Pagos.

**Pendiente para contabilizar como tercer flujo completo en producción:** cubrir el circuito HTTP de Pagos con dos actores y datos descartables, auditoría, concurrencia y aislamiento, resolver requisitos críticos documentados en [módulo de pagos](../modulo-pagos-proveedores-contratistas.md), presentar un PR revisable, fusionar a `main` con los checks obligatorios y verificar backend/frontend desplegados. No se ejecutaron transferencias bancarias y un abono administrativo registrado no equivale a conciliación bancaria.

## 5. Requisitos pendientes y controles de liberación

| Requisito | Situación al preparar la bitácora | Acción de cierre |
|---|---|---|
| `docs/pruebas.md` | Redactado y versionado en `develop` | Aprobar en revisión |
| Unitarias/integración/E2E central | Disponibles: monetarias, RBAC y HU-12 vía API/PGlite | Registrar ejecución verde; E2E de Pagos independiente permanece pendiente |
| Workflow por push y PR | Creado sin filtros y ejecución #12 aprobada; frontend con instalación temporal compatible | Sincronizar lockfile y configurar check obligatorio en `main` |
| Rama `main` protegida | No hay evidencia de Rulesets/Branch protection comprobada | Exigir PR, revisiones y checks obligatorios; conservar captura/enlace de configuración |
| Tercer flujo en producción | No acreditado; Pagos sigue en `develop` con requisitos pendientes | PR específico, CI, aprobación, merge y smoke test productivo |
| `docs/bitacora/semana-7.md` | Redactado y versionado en `develop` | Revisar referencias de CI/PR |
| Release `semana-7` | No publicado desde esta entrega | Crear después de verificar `main` y producción; adjuntar notas/evidencia |

## 6. Procedimiento de cierre de versión

1. Completar las pruebas faltantes del tercer flujo en entorno no productivo.
2. Crear un PR de alcance acotado para la funcionalidad, pruebas y documentación; revisar y aprobar contra `main`.
3. Verificar que `main` tenga reglas efectivas que exijan PR y los checks del workflow.
4. Fusionar únicamente con autorización y CI verde; comprobar despliegue real del commit fusionado.
5. Crear tag y release `semana-7` apuntando al commit verificado de `main`. No etiquetar anticipadamente `develop` como versión publicada.

Comando propuesto **solo cuando el PR y el despliegue estén aprobados**:

```bash
gh release create semana-7 --target main --title "Semana 7 — Calidad comprobable" \
  --notes-file docs/releases/semana-7.md
```

## 7. Limitaciones declaradas

No se verificó ni modificó la protección de rama de GitHub; no se fusionó ningún PR nuevo a `main`, no se desplegó el flujo de Pagos a producción y no se publicó un release. Las pruebas se ejecutan en CI con datos descartables en PGlite, no contra Neon Production. La verificación académica completa depende de esas evidencias posteriores.
