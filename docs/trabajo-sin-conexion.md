# SEMILLA — Trabajo de campo sin conexión (piloto retirado)

> **Registro histórico, no manual vigente.** Se retiró la pantalla, la captura y la sincronización locales del piloto. SEMILLA conserva su PWA instalable y el aviso de pérdida de conexión; las operaciones requieren Internet. No se borran automáticamente los datos cifrados que un dispositivo pudiera conservar. La guía siguiente documenta la experiencia anterior, no una funcionalidad disponible.

Decisión arquitectónica: [ADR 007 — Trabajo de campo sin conexión](decisiones/007-trabajo-campo-sin-conexion.md).

## Alcance de esta iteración

La PWA instalada utiliza un service worker con un precache versionado que incluye
el shell de React y todos los recursos públicos de su compilación. El trabajo
offline se habilita inicialmente para Campo con permisos `proyectos.ver` y
`actividades.avance.gestionar`, en un proyecto y sus actividades asignadas por
jornada. Permite preparar un registro local de avance cuantitativo o porcentual
y sincronizarlo como **BORRADOR** al servidor. No permite acceder a expedientes,
pagos, administración, validaciones ni otros módulos offline; las fotografías
y el envío a revisión se completan en Proyectos en línea.

## Prueba funcional en un teléfono

1. Con Internet, instalar SEMILLA y abrirla. Iniciar sesión como Campo con
   actividades abiertas asignadas. Evitar usar cuentas o datos sensibles reales
   para las pruebas.
2. En Proyectos, seleccionar **Trabajo de campo sin conexión**. Elegir proyecto,
   crear una frase offline distinta de la contraseña (al menos 12 caracteres)
   y descargar las actividades. Esperar confirmación de preparación.
3. Activar modo avión, cerrar y volver a abrir la PWA. Desde Acceso seleccionar
   **Abrir trabajo de campo sin conexión** y desbloquear con la frase.
4. Seleccionar actividad y registrar fecha, cantidad o porcentaje, descripción y
   observaciones. Guardar; debe indicar Pendiente. Cerrar y abrir otra vez y
   verificar que el borrador persiste sin enviar nada a la API.
5. Restaurar Internet con la jornada desbloqueada. La sincronización se intenta
   al recuperar conexión, al abrir/desbloquear y tras guardar; también existe
   el botón Sincronizar pendientes. Si no hay sesión activa, volver e iniciar sesión
   con la cuenta original. No se exige Background Sync ni se promete sincronizar
   con la aplicación cerrada.
6. En Proyectos, verificar que se creó un único avance BORRADOR; completar las
   fotos y enviarlo a revisión mediante el flujo normal. Si el servidor rechaza
   el registro (por ejemplo, meta alcanzada, permisos o una solicitud previa con
   la misma clave), revisar el historial antes de crear otro registro. El estado
   Requiere revisión conserva el original; cerrar la revisión local únicamente
   después de resolverlo manualmente.
7. Repetir en Android y iPhone, incluyendo cierre y reapertura, conexión débil,
   envío repetido, cambio de organización, logout, frase incorrecta, expiración,
   almacenamiento lleno y dos pestañas abiertas.

## Diseño y seguridad

- El service worker almacena exclusivamente archivos enumerados del build; nunca
  respuestas API, encabezados de autorización, archivos R2 ni credenciales.
- IndexedDB guarda una sola bóveda cifrada por instalación (jornada, actividades
  mínimas y borradores). AES-GCM con IV aleatorio y clave derivada de la frase
  mediante PBKDF2-SHA256, sal aleatoria y 600.000 iteraciones. La clave solo
  permanece en memoria mientras la pantalla está desbloqueada. No se persisten
  tokens, contraseñas de cuenta ni perfiles completos.
- El acceso local vence a las 24 horas, se bloquea al cerrar sesión o al recibir
  una negativa de autenticación en línea; esto no equivale a revocación remota
  instantánea. El reloj y el navegador del dispositivo no constituyen una
  autoridad de autenticación. La expiración limita el uso normal de la interfaz.
  La primera fase debe probarse solo en dispositivos controlados.
- La preparación y la sincronización requieren autorización real del servidor.
  Antes de sincronizar se renueva la sesión y se compara identidad y organización;
  el backend aplica sus reglas existentes. Se reutiliza la clave UUID de
  idempotencia; los rechazos 409 no se tratan como éxito, porque pueden ser
  conflictos o una respuesta anterior perdida. No se genera otra clave en un
  reintento.
- Las escrituras usan comparación transaccional de revisión para impedir que
  una pestaña sobrescriba datos más recientes de otra. Un fallo de almacenamiento
  se presenta como error, no como guardado correcto.
- No existe recuperación de la frase: perderla o eliminar datos del sitio puede
  causar pérdida de borradores no sincronizados. Se solicita almacenamiento
  persistente cuando está disponible, sin garantía de conservación. No utilizar
  dispositivos compartidos o datos sensibles de beneficiarios en el piloto.
- La sincronización en segundo plano con la app cerrada, las fotografías con
  idempotencia de carga y la gestión de conflictos del servidor son fases
  posteriores. No se ha modificado el backend ni la base de datos.

## Validación reproducible

Desde frontend, ejecutar `npm test`, `npm run build`, y después
`npm run preview`. El service worker se registra solo en compilación de
producción; Vite dev no prueba el precache. Los tests de build comprueban recursos
versionados, retorno del shell offline y exclusión de solicitudes privadas.
Los tests de unidad prueban cifrado, autorización local y formato de borradores.
La prueba funcional en dispositivos, la persistencia real de IndexedDB y los
flujos de sincronización end-to-end siguen siendo criterios de aceptación del
piloto.

## Evolución futura (no implementada)

La [propuesta de PWA integrada en los módulos habituales](propuestas/experiencia-offline-integrada.md) documenta la siguiente etapa acordada: una sola interfaz, formularios reutilizados y sincronización transversal. Su implementación queda aplazada. La experiencia anterior queda archivada como antecedente; no está disponible en la versión actual de develop.
