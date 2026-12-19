# Módulo Familias — expediente de vivienda y beneficiarios

## Referencia y objetivo
Referencia funcional: formulario de construcción de viviendas *House Construction Profile*, proporcionado por Ministerio Sal y Luz, adaptado a español. El módulo permite registrar, evaluar y dar seguimiento a la familia que solicita o recibe apoyo habitacional, y documentar quién es la familia beneficiaria y qué proyecto la atiende.

**Distinguir:** registro de la familia ≠ evaluación de elegibilidad ≠ adjudicación ≠ entrega de vivienda. Nunca considerar beneficiaria aprobada solo porque se creó una ficha.

## Modelo de datos existente (verificado en Neon Development)
- `familias`: familia, comunidad, nombre de referencia, dirección, número de casa, activo.
- `miembros_familia`: persona, parentesco, jefe de hogar, vigencia.
- `perfiles_familia`: evaluación por familia y proyecto, riesgo, integrantes, habitaciones, tipo de vivienda, ingreso mensual, foto, estado y observaciones. Estados: `PENDIENTE`, `EVALUADO`, `SELECCIONADO`, `DESCARTADO`, `FINALIZADO`.
- `proyectos`: la vivienda o programa de apoyo al que se vincula la familia.

No crear otra tabla `familias`. Extender el esquema mediante migraciones aditivas; no aplicar automáticamente a Production.

## Expediente en español
### Identificación
Código de expediente, fecha de levantamiento, comunidad/zona, dirección de referencia, nombre identificador de la familia, número de vivienda, estado de solicitud, proyecto de vivienda asociado, brigada vinculada, responsable y fecha de evaluación.

### Núcleo familiar
Responsables del hogar (madre, padre u otro tutor), identificación protegida, teléfono, ocupación, edad y relación con el hogar. Integrantes: nombre, fecha de nacimiento/edad, parentesco, escolaridad, tallas de pantalón/falda/zapatos **opcionales** para apoyo en especie. No asumir composición tradicional padre/madre; permitir hogares monoparentales y otros cuidadores.

### Situación socioeconómica y vivienda
Ingreso mensual estimado (L), fuente de ingreso, tenencia/condición de terreno, energía eléctrica, agua, pila, fosa o saneamiento, material y tipo de vivienda actual, habitaciones, composición y número de integrantes, vulnerabilidades evaluadas, nivel de riesgo y observaciones de campo. No usar estado civil como criterio automático de exclusión.

### Documentación acreditativa
Adjuntar PDF privados por categoría configurable: identificación del responsable, documento de propiedad/posesión o constancia pertinente, constancia comunitaria, solicitud de apoyo, evaluación socioeconómica, acta de selección, acta de entrega/recepción y otros soportes. **La lista exacta de documentos obligatorios queda pendiente de validación por Ministerio Sal y Luz**: el formulario de referencia no define esos requisitos.

Para cada documento: tipo, descripción, nombre de archivo original, tipo MIME, tamaño, clave privada en R2, fecha, cargado por, estado `PENDIENTE`/`APROBADO`/`RECHAZADO`, revisor, fecha, motivo de rechazo, versión e historial. Nunca guardar enlaces prefirmados permanentes ni documentos PDF como texto/base64 en PostgreSQL; guardar metadatos y la clave del objeto. Descargas con URL de vida corta, autorización y auditoría.

### Evidencias y seguimiento
Fotos del estado inicial, construcción y vivienda entregada; observaciones de visita, equipo/brigada responsable, fechas, hitos de validación y acta de entrega, historial auditable.

## Navegación propuesta
1. **Listado** de familias: búsqueda por nombre/código/comunidad, filtros por proyecto y estado; tarjetas resumidas sin números de identidad.
2. **Registrar familia**: identificación básica y comunidad; ficha guardada inicialmente como borrador/pendiente.
3. **Perfil familiar**: miembros y situación de vivienda, con edición protegida.
4. **Documentos PDF**: carga, revisión y versión; señalización de incompletos sin dar aprobación automática.
5. **Evaluación y selección**: verificación por COORDINADOR/ADMINISTRADOR, motivo y bitácora; evitar autoaprobación si aplica.
6. **Seguimiento de vivienda**: proyecto/brigada, fotografías, acta y fecha de entrega.

## Seguridad y aceptación
- Toda lectura y escritura filtrada por la organización de la sesión **desde SQL**, usando `comunidades.organizacion_id`, no solo controles de UI.
- DONANTE no puede consultar los expedientes familiares, identificaciones ni PDF, aunque patrocine el proyecto. Compartir información agregada y evidencias autorizadas por la ruta de donantes existente.
- Permisos separados para consulta, edición, documentos y validación. Revisar mapeo de permisos existentes antes de introducir códigos nuevos.
- PDF máximo 10 MB inicialmente, validar `application/pdf` y firma `%PDF-`, escaneo antimalware antes de descarga/consumo si se habilita la carga; bucket privado, claves segregadas por organización, URL de descarga con vencimiento corto.
- No registrar números de identidad ni URL firmadas en logs, analítica ni capturas.
- No borrar físicamente familias con historial; desactivar. Registrar creador y cambios significativos.
- Pruebas: CRUD autorizado; acceso de otra organización 404; donante 403; documento rechazado no da por completo el expediente; PDF inválido/tamaño excesivo 400; proyecto de otra organización rechazado; privacidad del portal del donante.

## Plan de implementación por entregas
- **F1:** CRUD de ficha base, listado, filtros por comunidad y permisos, conectado a `familias`.
- **F2:** ampliación de evaluación y miembros aprovechando `perfiles_familia` y `miembros_familia`, nuevas columnas si necesarias.
- **F3:** documentos privados en R2, revisión e historial; implementada carga binaria via backend en 047 (pendiente validación real de R2).
- **F4:** asignación de vivienda/brigada, visitas, entrega, resumen/impresión y pruebas multitenant, paso a `main`.

No trasladar datos de Development a Production ni marcar documentos como aprobados por defecto.


## Asignación de brigada y portal del donante (027)
- El vínculo es `perfiles_familia` → `asignaciones_familias_brigadas` → `brigadas_donantes`; no se duplica la familia por cada brigada.
- Solo pueden asignarse brigadas activas que ya patrocinan el proyecto correspondiente mediante `brigadas_donantes_proyectos`, dentro de la misma organización.
- El expediente distingue `PENDIENTE`/`EVALUADO` (lista de espera o evaluación), `SELECCIONADO` (aprobada para apoyo), `FINALIZADO` (apoyo finalizado) y `DESCARTADO` (no seleccionada).
- La aprobación y la entrega no se habilitan hasta cerrar la validación documental; la asignación de brigada, por sí sola, NO modifica el estado de elegibilidad.
- En Evidencias → Mapa de Impacto, el donante recibe un **resumen agregado por brigada** sin nombres, identidades, direcciones, ingresos ni PDF familiares.
- La cuenta DONANTE debe poseer acceso al proyecto en `proyectos_donantes` y su correo debe corresponder al correo de la ficha `donantes` de la brigada; esto es una restricción temporal. Para múltiples cuentas por brigada conviene introducir más adelante una tabla explícita cuenta–brigada y un editor de permisos.
- La lectura es en la consulta (no hay WebSocket ni notificaciones en tiempo real); refrescar el mapa obtiene los datos actualizados de Neon Development.
- **Pruebas pendientes**: 2 cuentas DONANTE con brigadas diferentes que financian el mismo proyecto; una familia asignada a cada una; comprobar que ambas ven solo sus conteos y no acceden a PDF, identidad ni otras brigadas.
- Migración 027 aplicada a Development; Production permanece sin cambios.


## Flujo unificado de Asignación de Viviendas (029)
- Desde **Familias → Asignación de viviendas**, el operador selecciona familia, brigada, cuenta DONANTE, proyecto existente de tipo vivienda o nombre/fecha de uno nuevo, y datos mínimos de evaluación.
- Una sola transacción crea o vincula el proyecto a la comunidad de la familia; registra el perfil `PENDIENTE`, vincula la brigada en `brigadas_donantes_proyectos` y `asignaciones_familias_brigadas`, vincula la ficha donante y asigna permisos de proyectos a las cuentas de la brigada.
- El catálogo de cuentas se limita a usuarios activos con rol DONANTE de la misma organización. Los proyectos vinculables deben ser de la misma comunidad, del tipo vivienda y no estar cancelados.
- La tabla `cuentas_brigadas_donantes` reemplaza la coincidencia de correos para el resumen de impacto familiar de la brigada; las cuentas ya relacionadas a ella consultan todos sus proyectos, incluidos los históricos. El CRUD completo de autorizaciones de cuenta–brigada y revocaciones aún necesita una pantalla administrativa específica.
- No se crea un segundo perfil para la misma familia y proyecto, ni se sobreescribe una evaluación anterior; ante conflictos se revierte la operación.
- La relación con la brigada no cambia los estados `SELECCIONADO` ni `FINALIZADO`. La aprobación documental y constancia de entrega siguen siendo obligatorias antes de esos cambios.
- Portal DONANTE: el listado y mapa siguen leyendo `proyectos_donantes`. El resumen de viviendas asignadas a brigadas verifica `cuentas_brigadas_donantes` sin incluir identidad familiar ni PDF.
- Los datos se actualizan al consultar/refrescar la pantalla, no mediante WebSocket.
- Migración 029 aplicada solamente a Neon Development; no aplicar a Production sin comprobaciones de seguridad.
- Pruebas pendientes: 2 brigadas de una misma organización con 2 cuentas donantes; permisos cruzados; familia de otra organización; proyecto de otra comunidad; múltiples cuentas por brigada; colisión familia-proyecto; rollback por conflicto; fechas inválidas; no exposición de documentos.

## Identificación del expediente y búsqueda institucional

La migración aditiva `database/sql/046_identificacion_familiar.sql` asigna un código estable `FAM-<número>` a cada expediente (incluidos los existentes) y permite un referente vigente por familia. El referente es un **miembro del hogar**, vinculado a su persona; `referente_tipo` distingue madre, padre, abuela, abuelo, tutor u otro. No implica jefatura del hogar. Los expedientes históricos mantienen el nombre previamente registrado hasta que el equipo designe un integrante. Si el referente sale del hogar, deja de ser el nombre visible sin borrar su historial. No se deduce la relación de forma automática.

- Registro inicial: comunidad, persona referente (madre por defecto; nombre/apellidos separados; ocupación, nacimiento, teléfono y estado civil opcionales) y datos de vivienda. El expediente, persona e integrante se crean en una única operación atómica. La referencia histórica es opcional, no se sincroniza como copia del nombre de la persona.
- Consulta: filtros de nombre del referente, apellidos, integrantes, código, comunidad y estado desde el servidor, con 24 registros por página y totales institucionales. Las búsquedas ignoran mayúsculas y tildes comunes y admiten palabras en diferente orden. La UI advierte de coincidencias de nombre en la comunidad (incluyendo integrantes y referencias históricas); nunca bloquea hogares distintos por nombres similares.
- Expedientes existentes: abrir Integrantes del hogar, seleccionar un integrante vigente, usar «Designar como referente» y confirmar su relación. Cambiar la persona referente conserva el expediente, archivos, evaluaciones y asignaciones.
- El API mantiene los permisos previos: ADMINISTRADOR y COORDINADOR con permiso de gestión pueden modificar; CAMPO con permiso de consulta puede buscar. DONANTE no accede a estos datos personales. La búsqueda no devuelve teléfono, estado civil ni fecha de nacimiento.

**Despliegue:** respaldar y confirmar la rama de Neon Development; ejecutar primero la migración 046 (después de las previamente requeridas) y luego actualizar backend y frontend de `develop`. No aplicar a producción hasta aprobar pruebas y flujo visual. El backend nuevo requiere 046; no desplegarlo antes de la migración. No es necesario volver a cargar familias existentes.

## Expediente documental y fotográfico (047)

El expediente se consulta por secciones: datos generales, integrantes, evaluación socioeconómica/habitacional, documentos, fotografías e historial de proyectos y apoyos. El formulario de evaluación reutiliza el contacto del referente para las nuevas evaluaciones y mantiene la copia histórica de las anteriores.

- **Documentos:** PDF de propiedad, posesión o tenencia del solar (`TENENCIA_TERRENO`), además de las categorías documentales anteriores. El usuario puede consultar el PDF mediante un enlace temporal. La revisión registra un respaldo institucional, no certifica jurídicamente la propiedad.
- **Fotografías:** categorías `FOTO_FAMILIA` y `FOTO_VIVIENDA_ACTUAL`; JPG, PNG o WebP privados, con vista previa bajo demanda. Se permiten varios archivos por categoría y se conserva su fecha de carga. Obtener autorización de la familia antes de fotografiarla.
- **Seguridad:** límite 10 MB por archivo; comprobación de cabecera binaria y MIME/categoría por backend; subida binaria vía backend a R2 (sin PUT directo del navegador); clave generada por servidor, sin nombre personal; metadatos y auditoría atómicos; compensación de objetos sin registro cuando falla la persistencia. Los enlaces de lectura expiran en 120 segundos. ADMINISTRADOR y COORDINADOR con permiso de gestión pueden cargar y revisar, sin autoaprobación; CAMPO autorizado consulta. DONANTE no accede. No se modifica el proceso de selección/entrega ni se considera la mera carga como aprobación del apoyo.
- **Despliegue:** ejecutar `database/sql/047_evidencias_expediente_familiar.sql` en Neon Development *antes* de probar el backend actualizado; conserva los PDF anteriores. Requiere las migraciones 026 y 046 aplicadas y R2 privado configurado con permisos de escritura/lectura/eliminación. No aplicar automáticamente a producción. Realizar una prueba de subida y consulta real en desarrollo; los tests automatizados usan almacenamiento simulado.
