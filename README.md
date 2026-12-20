# Semilla

**Recursos que generan desarrollo**

Semilla es una plataforma web para la gestión integral de recursos, familias, proyectos, donaciones y actividades en programas de desarrollo comunitario, con funcionamiento web en línea y un objetivo futuro de trabajo sin conexión.

## Objetivo

Centralizar y dar trazabilidad a la información de programas de desarrollo comunitario, permitiendo relacionar comunidades, familias, beneficiarios, proyectos, recursos, donaciones, actividades y evidencias desde una sola plataforma.

## Stack tecnológico actual

- **Frontend:** React, TypeScript, Vite, CSS, ECharts, Gridstack, React Flow y Tiptap.
- **Backend:** Node.js, Express, TypeScript, pg, JWT y scrypt; dependencias y utilidades de Prisma.
- **Persistencia:** PostgreSQL en Neon y Cloudflare R2 para evidencias.
- **Despliegue:** Vercel (frontend), Render (API) y GitHub Actions (validación).

## Arquitectura

Frontend independiente y backend monolítico modular, comunicados mediante REST sobre HTTPS. PostgreSQL conserva los datos relacionales y R2 las evidencias privadas. El acceso se controla por organización, roles y permisos vigentes.

Consultar [arquitectura de Semilla](docs/arquitectura.md) para los diagramas de contexto, contenedores, capas y segundo flujo.

## Estructura del repositorio

```text
semilla-gestion-comunitaria/
├── frontend/
├── backend/
├── database/
├── docs/
│   ├── vision.md
│   ├── mapa-historias.md
│   ├── modelo-datos.md
│   ├── plan.md
│   ├── seguridad-autenticacion.md
│   ├── arquitectura.md
│   ├── decisiones/
│   │   ├── README.md
│   │   ├── 001-monolito-modular.md
│   │   ├── 002-aislamiento-multitenant.md
│   │   └── 003-evidencias-y-resultados.md
│   └── bitacora/
│       ├── semana-1.md
│       ├── semana-2.md
│       ├── semana-3.md
│       ├── semana-5.md
│       └── semana-6.md
├── .gitignore
└── README.md
```

## Documentación académica

### Base del proyecto

- [Visión del proyecto](docs/vision.md)
- [Seguridad y autenticación](docs/seguridad-autenticacion.md)

### Semana 1

- [Bitácora - Semana 1](docs/bitacora/semana-1.md)
- Release: `semana-1`

### Semana 2 - Del cliente al backlog

- [Mapa de historias de usuario](docs/mapa-historias.md)
- [Plan de trabajo y backlog priorizado](docs/plan.md)
- [Bitácora - Semana 2](docs/bitacora/semana-2.md)
- Release requerido: `semana-2`

### Semana 3 - Datos que sostienen el negocio

- [Modelo de datos del producto completo](docs/modelo-datos.md)
- [Bitácora - Semana 3](docs/bitacora/semana-3.md)
- Etiqueta de entrega: `semana-3`
- El documento refleja la etapa de modelado de la semana 3; el esquema ha evolucionado con las migraciones posteriores.

### Semana 5 - MVP en manos de usuarios

- [Guion de pruebas y observaciones preliminares](docs/pruebas-usuarios.md).
- [Bitácora - Semana 5](docs/bitacora/semana-5.md).
- Organizaciones piloto: **Corazón para Honduras**, **Ministerio Sal y Luz** y **Glow International**.
- Pruebas previstas con **3 a 5 personas reales**; resultados y decisión de hipótesis pendientes de registrar.
- Mejoras planificadas en los issues [#42](https://github.com/leortiz41/semilla-gestion-comunitaria/issues/42), [#43](https://github.com/leortiz41/semilla-gestion-comunitaria/issues/43), [#44](https://github.com/leortiz41/semilla-gestion-comunitaria/issues/44) y [#45](https://github.com/leortiz41/semilla-gestion-comunitaria/issues/45).

### Semana 6 — Segundo flujo y decisiones

- [Arquitectura: contexto, contenedores, capas y carpetas](docs/arquitectura.md).
- [Registro de decisiones de arquitectura (ADR)](docs/decisiones/README.md).
- [Bitácora de la semana 6](docs/bitacora/semana-6.md).
- Segundo flujo: planificación, ejecución, revisión de avances y consulta de resultados por donantes.
- Etiqueta de entrega requerida: `semana-6`.

## Flujo de ramas

- `main`: producción y entregas estables.
- `develop`: integración y desarrollo.
- Las mejoras se integran en `develop` y se promueven a `main` mediante PR.

## Estado funcional actual

La plataforma integra autenticación y permisos multi-tenant, Superadministración, Dashboard, zonas, comunidades, expedientes de familias, proveedores, pagos y contratos, planificación y seguimiento de proyectos, evidencias, donantes y configuración institucional. También incorpora reportes, notificaciones internas y observabilidad. Las evidencias históricas se conservan en las bitácoras. La verificación de cada flujo en producción se distingue de las pruebas efectuadas en desarrollo y CI.

## Enfoque offline-first

Semilla está diseñada para apoyar trabajo en comunidades rurales con conectividad limitada. La aplicación podrá almacenar temporalmente información de campo en el dispositivo y sincronizarla con el servidor cuando vuelva a existir conexión.

## Despliegues

- Frontend: `https://semilla-gestion-comunitaria.vercel.app`
- Backend: `https://semilla-api.onrender.com`
- Health check: `https://semilla-api.onrender.com/api/health`

## Proyecto académico

Repositorio oficial del proyecto **Semilla - Gestión Comunitaria**.

Token de propiedad del proyecto:

`LEARN-CAP-4EC8DB14`

## Instalación y ejecución local

Requisitos: Git, Node.js compatible con las dependencias instaladas (se recomienda Node 24 LTS), npm y una base PostgreSQL de desarrollo independiente de producción.

```bash
git clone https://github.com/leortiz41/semilla-gestion-comunitaria.git
cd semilla-gestion-comunitaria
git switch develop
cd backend
npm ci
cp .env.example .env
```

Configura las variables privadas y prepara la base aplicando las migraciones del directorio database en su orden documentado. No ejecutes migraciones sobre producción sin respaldo y revisión. Comprueba la conexión con `npm run db:test` y ejecuta `npm run dev`.

En otra terminal, desde la raíz:

```bash
cd frontend
npm ci
cp .env.example .env
npm run dev
```

Abre la dirección local indicada por Vite. Para obtener acceso utiliza el procedimiento de inicialización autorizado de la plataforma; no existen credenciales públicas de producción.

## Variables de entorno (sin valores)

Backend: `PORT`, `NODE_ENV`, `FRONTEND_URL`, `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `JWT_SECRET`, `JWT_EXPIRES_IN_MINUTES`, `REFRESH_TOKEN_EXPIRES_IN_DAYS`, `REFRESH_COOKIE_NAME`.

Inicialización temporal: `SEMILLA_SECRETO_INICIALIZACION`, `SEMILLA_IDENTIFICADOR_ORGANIZACION_INICIALIZACION`. Retirar el secreto después del primer uso.

Observabilidad opcional: `SENTRY_ENABLED`, `SENTRY_DSN`, `SENTRY_ENVIRONMENT`.

Correo y recuperación opcionales: `NOTIFICACIONES_ENABLED`, `RESEND_API_KEY`, `RESEND_FROM`, `RECUPERACION_ENABLED`, `RECUPERACION_ORIGEN`.

Telegram y notificaciones opcionales: `NOTIFICACIONES_OUTBOX_ENABLED`, `TELEGRAM_ENABLED`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `TELEGRAM_WORKER_ENABLED`, `TELEGRAM_WEBHOOK_SECRET`, `NOTIFICACIONES_INTERNAS_ENABLED`, `NOTIFICACIONES_VENCIMIENTOS_ENABLED`.

Frontend: `VITE_API_URL`, `VITE_SENTRY_ENABLED`, `VITE_SENTRY_DSN`, `VITE_SENTRY_ENVIRONMENT`.

Consultar los archivos .env.example y la configuración del almacenamiento R2 antes de activar integraciones. Nunca guardar secretos en Git ni en variables VITE_, que son públicas.

## Publicación

1. Preparar PostgreSQL en Neon, respaldar y aplicar migraciones revisadas.
2. Configurar almacenamiento privado R2 y credenciales exclusivamente en backend.
3. En Render, configurar el servicio desde backend, instalación y compilación con npm ci y npm run build, inicio con npm start y variables privadas. Verificar /api/health.
4. En Vercel, seleccionar frontend como raíz, ejecutar npm run build y publicar dist; configurar VITE_API_URL hacia la API HTTPS.
5. Configurar FRONTEND_URL con los orígenes autorizados. Validar sesión, permisos, evidencias y disponibilidad.
6. Promover develop a main mediante PR con checks aprobados. Verificar despliegue antes de publicar una etiqueta de entrega.

## Validación reproducible

```bash
cd backend
npm ci
npm run build
npm run test:expedientes
npm run arquitectura:auditar
npm run arquitectura:gate:test
npm run arquitectura:gate
npm audit --audit-level=critical
cd ../frontend
npm ci
npm test
npm run build
npm audit --audit-level=critical
```

Usar datos descartables y servicios de prueba. Los comandos no constituyen evidencia de ejecución hasta registrar sus resultados.

## Índice de documentación técnica y de usuario

- [Manual por rol con capturas](docs/manual.md)
- [Centro de ayuda (código fuente)](frontend/public/ayuda/index.html) · [Abrir en SEMILLA](https://semilla-gestion-comunitaria.vercel.app/ayuda/)
- [Presentación del producto (HTML autocontenido)](frontend/public/presentacion.html) · [Abrir presentación publicada](https://semilla-gestion-comunitaria.vercel.app/presentacion.html)

Con Vite en ejecución, consulta el centro de ayuda en `/ayuda/` y la presentación en `/presentacion.html` sobre la dirección local indicada por el servidor.

### Documentación técnica

- [Arquitectura](docs/arquitectura.md)
- [Modelo de datos](docs/modelo-datos.md)
- [Decisiones arquitectónicas](docs/decisiones/README.md)
- [Estrategia de pruebas](docs/pruebas.md)
- [Seguridad](docs/seguridad.md)
- [Operación y disponibilidad](docs/operacion.md)
- [Bitácora semana 9](docs/bitacora/semana-9.md)

- [Trabajo de campo sin conexión (registro histórico del piloto retirado)](docs/trabajo-sin-conexion.md)
- [Propuesta de alcance futuro: PWA offline integrada](docs/propuestas/experiencia-offline-integrada.md)
