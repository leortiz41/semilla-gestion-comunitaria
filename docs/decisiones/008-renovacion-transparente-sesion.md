# ADR-008 — Renovación transparente de sesión

- Fecha: 20 de diciembre de 2026.
- Estado: aceptada; validación funcional en el navegador de producción pendiente.

## Contexto

Un usuario activo puede continuar editando un expediente familiar u otro formulario
después del vencimiento del JWT de acceso. Las solicitudes devolvían el error
«Token inválido o expirado» sin usar la renovación que ya ofrecía el backend.
Cerrar la sesión o recargar la aplicación podía descartar información no guardada.

## Decisión

Reutilizar el mecanismo existente de refresh token rotatorio en cookie HttpOnly,
sin ampliar la vigencia de los JWT ni introducir un almacén persistente de
credenciales. El cliente transversal del frontend, en
`infraestructura/autenticacion`, mantiene el JWT vigente en memoria y conserva una
referencia estable para los componentes React. Así no se reinician efectos,
formularios ni modales por una renovación.

Ante un HTTP 401 con el mensaje exacto emitido por el middleware de autenticación
antes de ejecutar controladores, el cliente solicita una renovación y repite una
sola vez la operación original, con su cuerpo y encabezados. Las demás respuestas
401, los 403, los conflictos, fallos de red o errores del servidor no originan
reintentos automáticos de escrituras. Los streams no se repiten. El cliente
centraliza la petición JSON común y las peticiones autenticadas directas
de cada módulo; las descargas públicas no usan credenciales.

Las renovaciones concurrentes en la misma pestaña comparten una promesa.
La cola de operaciones de autenticación y Web Locks, cuando está disponible,
serializan login, refresh y logout en pestañas del mismo origen. Una renovación
no reenvía información si cambian el usuario o la organización. El cierre de
sesión invalida la referencia local antes de procesar operaciones pendientes.
El backend sigue verificando permisos, organización y versión de credenciales
en cada solicitud; los permisos visibles se actualizan mediante la renovación
explícita habitual.

## Alternativas descartadas

- JWT de duración extensa o sin vencimiento: aumenta la exposición ante robo.
- Renovar con temporizadores indefinidos incluso sin actividad: mantiene vivas
  sesiones abandonadas y genera solicitudes innecesarias.
- Recargar la aplicación ante cada 401: destruye el contexto de trabajo.
- Reintentar cualquier error: puede duplicar operaciones sensibles.

## Consecuencias y límites

No requiere migraciones, nuevas variables, reglas de negocio ni cambios de API.
El usuario permanece en el formulario cuando vence el JWT durante una sesión
renovable. Si la cookie expiró, fue revocada o está bloqueada por el navegador,
no es posible renovar: se conserva la pantalla y se informa el fallo. No se
implementa aquí reautenticación dentro del formulario, persistencia de borradores
ni sincronización offline. Sin Web Locks no hay garantía de exclusión entre
pestañas distintas. La API debe permitir el envío de la cookie desde el origen
de frontend; se debe comprobar en Brave/Chrome y en la PWA instalada.

## Validación

- Pruebas de cliente: expirar durante una escritura de integrantes, concurrencia,
  cargas multipart/binarias, límites de reintento, cancelación y cambios de
  identidad, logout, destino externo y cobertura de módulos.
- CI existente: pruebas, build y Architecture Quality Gate.
- Aceptación manual en un entorno de prueba: iniciar sesión, abrir un expediente
  y escribir datos; esperar el vencimiento del JWT (o configurar una vigencia
  reducida solo en un backend de prueba); guardar sin cerrar el modal. Confirmar
  una llamada a refresh y un solo registro creado. Repetir con dos pestañas.
  Deshabilitar la cuenta o revocar la sesión y comprobar que no se reenvían datos.
  No realizar pruebas que registren pagos reales en producción.
