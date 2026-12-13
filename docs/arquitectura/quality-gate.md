# Architecture Quality Gate — SEMILLA

Estado: implementación inicial, pendiente de validación local y CI. Complementa ADR-006.

## Ejecución
Desde backend:
```bash
npm ci --prefix tools/arquitectura
npm run arquitectura:gate:test
npm run arquitectura:gate
```

El workflow Architecture Quality Gate ejecuta estas verificaciones en push y PR a develop/main. Para bloquear fusiones, configurar el check como obligatorio en la protección de main en GitHub; el workflow por sí solo no modifica esa protección.

## Política
Se bloquean nuevos hallazgos de SQL fuera de repositorios, dominio acoplado, controladores/servicios con Pool, dependencias entre módulos, referencias antiguas, imports no resueltos, adaptadores heredados y ciclos. Las excepciones históricas se registran en backend/tools/arquitectura/quality-gate-baseline.json por grupo, archivo y detalle del auditor, con multiplicidad, motivo, responsable y condición de retiro. La línea no forma parte de la identidad. El detalle SQL es el prefijo que entrega el auditor; no es una huella del SQL completo. No se permite reutilizar una excepción en otro archivo. Al eliminar una infracción debe retirarse su excepción en el mismo commit. Las referencias dinámicas permanecen informativas hasta clasificarlas.

La línea base parte de la inspección del commit 62a9f5ef5722a822f20e31ea6191a8ba0be4eb0d; requiere contrastarse con la auditoría local. No añadir excepciones sin revisión y justificación explícitas. La revisión de cambios a la línea base, al auditor o al gate es obligatoria en el proceso humano. No constituye por sí sola una garantía de seguridad ni de cumplimiento integral.

## Estándar de nuevos módulos
Rutas HTTP y middleware; controladores de entrada/salida; servicios con casos de uso; dominio puro; puertos específicos; repositorios con SQL parametrizado y filtros tenant; composición que inyecta adaptadores; API pública entre módulos. No crear carpetas vacías. Frontend organizado por funcionalidades, hooks y API tipada. Cada módulo debe incluir pruebas de reglas, permisos, aislamiento, persistencia y errores relevantes, compilación y documentación. Consultar ADR-006. Las transacciones sensibles y la autorización conservan sus invariantes.

## Plan restante
1. Validar creación de cuentas y el gate inicial.
2. Desacoplar edición, retiro, roles, accesos y credenciales de Usuarios; revisar Autenticación.
3. Auditar dominio, transacciones, contratos públicos y dependencias frontend.
4. Clasificar SQL de infraestructura y referencias dinámicas.
5. Ampliar las comprobaciones del auditor según ADR-006, revisar seguridad, documentar diagramas C4 actuales/objetivo y ejecutar pruebas integrales.
6. Proteger main y promover develop tras validación.

No confundir reducción de servicios con Pool con porcentaje de cumplimiento total de arquitectura.
