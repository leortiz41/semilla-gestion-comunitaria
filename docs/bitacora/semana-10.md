# Bitácora — Semana 10: Documentación y presentación final del producto

**Fecha:** 19 de diciembre de 2026 (hora de Honduras)  
**Proyecto:** SEMILLA — Gestión Comunitaria  
**Responsable:** Milton Leonel Ortiz Baca  
**Programa:** Ingeniería en Informática  
**Organización de referencia:** Ministerio Sal y Luz  
**Rama de trabajo:** `develop` · **Rama de producción:** `main`

## 1. Objetivo

Consolidar la entrega final del producto mediante documentación de uso por rol, documentación técnica reproducible y una presentación pública autocontenida. Completar las mejoras de experiencia de usuario, comprobar la calidad de la versión y conservar evidencias rastreables en el repositorio para que tanto el cliente como un evaluador puedan conocer, utilizar y revisar SEMILLA.

## 2. Trabajo realizado

### Experiencia de usuario y Superadministración

- Se revisó el aspecto visual del panel de Superadministración para mantener una presentación consistente con los demás módulos: tarjetas de indicadores, distribución de secciones, jerarquía visual, legibilidad y contraste del texto.
- Se ajustaron las vistas de plataforma y los estilos de cuentas de organización. El responsable revisó visualmente la interfaz en local y confirmó que las pruebas ejecutadas durante el desarrollo pasaron.
- La mejora final de este módulo se concentró en la interfaz; no modificó las reglas de negocio, la autorización ni el esquema de PostgreSQL en el PR de documentación y Superadministración.

### Manual de usuario

- Se creó [docs/manual.md](../manual.md) en español, organizado por los roles Superadministrador, Administrador, Coordinador, Campo y Donante.
- Se describieron pasos de acceso, tareas frecuentes, manejo de avances, solicitudes de pago, consulta de resultados, notificaciones y buenas prácticas de seguridad, sin tablas de endpoints.
- Se incorporaron cinco capturas reales en formato WebP en [docs/imagenes/manual/](../imagenes/manual/), una por cada rol.
- Se integró la guía resumida por rol en el [centro de ayuda](../../frontend/public/ayuda/index.html) de la aplicación, con instrucciones desplegables y enlaces al manual completo y a la presentación.

### Documentación técnica y entrega reproducible

- Se actualizó el [README](../../README.md) con el propósito, tecnologías, arquitectura general, instalación local, configuración mediante variables de entorno, publicación, validación y enlaces de documentación.
- Se mantuvieron disponibles los documentos de [arquitectura](../arquitectura.md), [modelo de datos](../modelo-datos.md), [decisiones arquitectónicas](../decisiones/README.md), [pruebas](../pruebas.md), [seguridad](../seguridad.md) y [operación](../operacion.md).
- Se comprobó la existencia de [docs/db-export.json](../db-export.json). Su metadato indica que fue generado el 6 de diciembre de 2026 a partir del esquema público de PostgreSQL en Neon, con estructura y conteos, sin registros individuales. Es una evidencia histórica: las migraciones posteriores deben considerarse al interpretar el esquema y no se afirma que constituya un respaldo actualizado de producción.
- Se conservó el token académico de propiedad `LEARN-CAP-4EC8DB14` en el README y la presentación.

### Presentación del producto

- Se desarrolló [frontend/public/presentacion.html](../../frontend/public/presentacion.html), un único documento HTML con estilos internos y cuatro diagramas SVG integrados, sin dependencias externas de CSS o JavaScript.
- La presentación contiene las ocho secciones obligatorias: problema, solución, funcionalidades, arquitectura, tecnologías, manual de uso resumido, cliente y autor.
- La validación estructural contabilizó 1,107 palabras de contenido HTML visible, excluyendo CSS y SVG, por encima del mínimo de 700.
- Se incorporaron enlaces a la aplicación, al repositorio y a la documentación, además del token de propiedad.
- Se confirmó la carga pública de la presentación y el centro de ayuda después de promover los cambios a producción.

## 3. Evidencias y validación

| Evidencia | Resultado |
|---|---|
| Manual por rol | Cinco roles documentados y cinco capturas WebP incorporadas |
| Pruebas específicas de documentación | 3 de 3 aprobadas: capturas, ayuda y presentación |
| Requisitos de la presentación | 8 secciones, 1,107 palabras y 4 diagramas SVG |
| Frontend CI del PR #70 | Aprobado |
| Architecture Quality Gate del PR #70 | Aprobado |
| Calidad verificable del PR #70 | Aprobado |
| Vercel del PR #70 | Exitoso |
| Architecture Quality Gate posterior al merge | Aprobado |
| Calidad verificable posterior al merge | Aprobado |
| Despliegue de producción en Vercel | Exitoso |
| Centro de ayuda y presentación en producción | Acceso público verificado |
| Exportación JSON de base de datos | Archivo existente; fecha de generación 06/12/2026 |
| Etiqueta o release semana-10 | Pendiente de publicación sobre la revisión que incluya esta bitácora |

**Pruebas reproducibles desde la raíz del repositorio:**

```bash
cd frontend
npm ci
npm test
npm run build
```

Prueba documental específica, desde `frontend`:

```bash
node --test tests/documentacion-academica.test.mjs
```

Las tres pruebas comprueban referencias y encabezados binarios de capturas WebP, disponibilidad de los cinco roles y enlaces en el centro de ayuda, y estructura, extensión, recursos autocontenidos y token de la presentación. No sustituyen pruebas de usabilidad con usuarios ni la verificación de todos los servicios externos.

## 4. Trazabilidad de cambios

- [Commit 5864117](https://github.com/leortiz41/semilla-gestion-comunitaria/commit/5864117): manual de usuario.
- [Commit 806e723](https://github.com/leortiz41/semilla-gestion-comunitaria/commit/806e723): actualización del README.
- [Commit 858b424](https://github.com/leortiz41/semilla-gestion-comunitaria/commit/858b424): presentación HTML.
- [Commit 03c70be](https://github.com/leortiz41/semilla-gestion-comunitaria/commit/03c70be): diagrama del ecosistema tecnológico.
- [Commit eccdc188](https://github.com/leortiz41/semilla-gestion-comunitaria/commit/eccdc188f5ae859828e975b89d4e2e4269e3270e): integración de ayuda por rol, capturas y pruebas documentales.
- [Pull Request #70](https://github.com/leortiz41/semilla-gestion-comunitaria/pull/70): promoción a `main` de 12 commits y 12 archivos.
- [Commit de producción 3c38af3](https://github.com/leortiz41/semilla-gestion-comunitaria/commit/3c38af3856394783d14493c57fc12e6d19d04008): fusión del PR #70.
- [Control de arquitectura en main](https://github.com/leortiz41/semilla-gestion-comunitaria/actions/runs/50477425744): aprobado.
- [Calidad verificable en main](https://github.com/leortiz41/semilla-gestion-comunitaria/actions/runs/50477425684): aprobado.

## 5. Decisiones y aprendizaje

- Mantener el manual en Markdown como referencia del repositorio y ofrecer instrucciones resumidas dentro de la aplicación mejora la accesibilidad sin acoplar la documentación al backend.
- Emplear SVG integrado evita solicitudes externas para presentar los diagramas y facilita compartir el HTML como un único archivo.
- Mantener la arquitectura modular por capas y separar los cambios visuales de la lógica de negocio reduce el riesgo de regresiones.
- Automatizar la comprobación de requisitos documentales permite detectar enlaces a capturas ausentes, secciones faltantes o pérdida de elementos obligatorios.
- Una compilación exitosa y un despliegue confirmado no equivalen a una auditoría exhaustiva de seguridad, rendimiento o usabilidad. La evidencia debe distinguir entre pruebas automatizadas, validación local y comprobación pública.

## 6. Resultado y próximos pasos

Se dispone del manual de los cinco roles, documentación técnica, README, centro de ayuda y presentación pública. El PR #70 fue fusionado y el despliegue de producción se verificó. Esta bitácora completa el registro del trabajo efectuado durante la semana 10.

Para cerrar la entrega académica corresponde integrar esta bitácora a `main`, verificar que el exportador de datos refleje el alcance exigido por el módulo y publicar la etiqueta o release `semana-10` sobre el commit final que incluya los documentos. Mantener como actividades posteriores el seguimiento operativo, la actualización de documentación y las validaciones de aceptación que requieran acceso autorizado a datos reales.

## 7. Enlaces de entrega

- Aplicación: https://semilla-gestion-comunitaria.vercel.app/
- Centro de ayuda: https://semilla-gestion-comunitaria.vercel.app/ayuda/
- Presentación: https://semilla-gestion-comunitaria.vercel.app/presentacion.html
- Repositorio: https://github.com/leortiz41/semilla-gestion-comunitaria
- Token académico: `LEARN-CAP-4EC8DB14`

## Anotación posterior — piloto PWA

Se exploró un piloto de trabajo sin conexión en una pantalla independiente. Tras revisar la experiencia de uso se decidió retirarlo de develop y aplazar el trabajo offline integrado en los formularios habituales. Se conservan la instalación PWA, el aviso de desconexión, la [propuesta futura](../propuestas/experiencia-offline-integrada.md) y el [ADR 007 histórico](../decisiones/007-trabajo-campo-sin-conexion.md). No se modifican reglas de negocio ni datos del servidor.
