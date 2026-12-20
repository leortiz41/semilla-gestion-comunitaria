# Propuesta de alcance futuro — SEMILLA offline-first integrada

**Fecha de registro:** 19 de diciembre de 2026.  
**Estado:** propuesta acordada como orientación futura; implementación aplazada.  
**Alcance:** evolución posterior al piloto PWA; sin fecha de entrega comprometida.

## Motivación

El personal de Campo del Ministerio Sal y Luz visita comunidades con conectividad intermitente. El piloto de jornada offline permitía preparar actividades asignadas y registrar borradores en una pantalla independiente. En la validación de escritorio se comprobó la preparación de una jornada, la detección de desconexión y el acceso a las actividades guardadas. La sincronización de extremo a extremo y la validación en teléfonos no se completaron. El piloto fue retirado de develop para evitar duplicar interfaces; se mantiene la PWA instalable con aviso de desconexión.

La orientación futura es utilizar la aplicación habitual tanto con conexión como sin ella. No se pretende duplicar formularios, navegación ni lógica de cada módulo.

## Experiencia de usuario deseada

1. El usuario inicia sesión con Internet y prepara los datos autorizados que necesitará durante la visita.
2. En la PWA instalada abre Proyectos, selecciona un proyecto y una actividad desde las pantallas existentes.
3. Completa el formulario habitual. Al pulsar **Guardar para continuar**, si no hay conexión, SEMILLA conserva un borrador local y confirma únicamente el guardado en el dispositivo.
4. Puede continuar con otros registros autorizados, consultar el estado de los pendientes y recuperar borradores después de reabrir la aplicación.
5. Al restablecerse la conexión y comprobarse la identidad y permisos vigentes, se intenta sincronizar la cola. También se contempla una acción manual de reintento.
6. Un avance sincronizado sigue el flujo de negocio normal: borrador en servidor, envío a revisión y validación por los roles correspondientes. No equivale a aprobación.

Los mismos controles, componentes visuales y formularios se reutilizarán cuando sea viable. Las acciones no soportadas offline deben indicarse claramente; ninguna pantalla debe aparentar que dispone de datos que no fueron descargados.

## Arquitectura de referencia

```mermaid
flowchart TD
    UI["Interfaz habitual de SEMILLA"]
    UI --> P["Proyectos"]
    UI --> F["Familias"]
    UI --> C["Comunidades"]
    P --> I["Infraestructura offline transversal"]
    F --> I
    C --> I
    I --> Q{"¿Conexión y sesión válidas?"}
    Q -->|Sí| API["API Express"]
    Q -->|No: guardado permitido| L["IndexedDB cifrado"]
    L --> S["Cola de sincronización"]
    S -->|Reautorización y reintento| API
    API --> DB["PostgreSQL"]
    API --> R2["Evidencias privadas R2"]
```

La infraestructura compartida propuesta debe gestionar conectividad, almacenamiento cifrado, cola, estados y reintentos sin introducir dependencias directas entre dominios. Cada módulo define explícitamente sus datos descargables y operaciones permitidas. El backend conserva la autoridad sobre reglas, permisos, aislamiento multitenant, validaciones y auditoría.

Se evaluarán los antecedentes del Service Worker, la bóveda cifrada IndexedDB, el modelo de borradores y las claves de idempotencia del piloto retirado, disponibles en el historial de Git. No se cachearán indiscriminadamente respuestas privadas ni se persistirán credenciales. El mecanismo de sesión local debe ser explícito y limitado; no equivale a iniciar sesión en el servidor sin conexión.

## Hoja de ruta propuesta

| Fase | Alcance futuro | Criterio principal de aceptación |
|---|---|---|
| 0 | Revisión del antecedente técnico y diseño integrado | Diseño revisado, riesgos y pruebas de aceptación definidos |
| 1 | Infraestructura transversal e integración en Proyectos | Formulario habitual de nuevo avance permite guardar localmente y sincronizar sin duplicar interfaz |
| 2 | Fotografías y evidencias | Captura/selección offline, límites de almacenamiento, cifrado, carga idempotente y verificación de autorización |
| 3 | Familias e integrantes | Consulta y captura autorizadas, minimización de datos sensibles, prevención de duplicados y dependencias entre registros |
| 4 | Comunidades y diagnósticos | Formularios existentes con descarga selectiva y sincronización de registros autorizados |
| 5 | Centro global de sincronización | Pendientes, errores, reintentos, conflictos, trazabilidad y resolución explícita |
| 6 | Validación integral y despliegue progresivo | Pruebas de dispositivos, conectividad, seguridad, regresión, operación y aceptación por usuarios |

El orden es orientativo y está sujeto a priorización, análisis de riesgo y aprobación antes de cada fase.

## Indicadores propuestos

- En línea / sin conexión / sincronizando.
- Guardado en el dispositivo / pendiente / sincronizado / requiere revisión.
- Cantidad de operaciones pendientes y acción manual de sincronización.
- Fecha de última consulta y advertencia de información desactualizada.
- Confirmación explícita cuando una operación ya está registrada en el servidor.

## Seguridad, conflictos y límites

- Descargar solo información necesaria y autorizada por cuenta y organización. Separar datos de distintos usuarios y bloquearlos al cerrar sesión o cambiar de identidad.
- Mantener cifrado, expiración local y control de acceso en dispositivos. Evaluar amenazas, pérdida de dispositivo, cuotas, conservación de datos y recuperación de pendientes antes de incorporar expedientes sensibles.
- Mantener claves de idempotencia estables; distinguir fallo de red, conflicto, rechazo de permisos y respuesta perdida. Nunca considerar un rechazo como éxito ni sobrescribir datos del servidor silenciosamente.
- En operaciones relacionadas, ordenar dependencias, resolver identificadores y evitar la creación duplicada. Definir una política de conciliación explícita por operación.
- Las aprobaciones financieras, validaciones de avances y operaciones administrativas sensibles continuarán requiriendo conexión, autenticación y autorización real del servidor.
- El alcance no incluye replicar toda la base de datos ni garantizar sincronización con la aplicación cerrada. Cualquier mejora de segundo plano debe evaluarse según capacidades del navegador y del dispositivo.

## Validación y gobierno del cambio

Cada fase requerirá pruebas unitarias, integración, build PWA, pruebas de regresión y flujos end-to-end con datos de prueba, incluyendo pérdida y recuperación de red, reabertura, expiración, revocación al volver a conectarse, cambios de cuenta/organización, cuotas, concurrencia y respuestas perdidas.

Se mantendrán el ADR 006 (monolito modular por capas), el Quality Gate sin excepciones nuevas, las auditorías de dependencias y el pipeline CI/CD. Antes de implementar la arquitectura integrada se formalizará la decisión correspondiente mediante un nuevo ADR o revisión explícita del vigente. Se trabajará en develop, con PR a main después de la validación.

## Estado actual y decisión de aplazamiento

El piloto se retira del código activo. El [ADR 007](../decisiones/007-trabajo-campo-sin-conexion.md) y la [guía histórica](../trabajo-sin-conexion.md) conservan la experiencia anterior; no describen capacidades actuales. La aplicación conserva instalación PWA y aviso de desconexión. Ninguna fase futura debe presentarse como funcionalidad ya implementada.
