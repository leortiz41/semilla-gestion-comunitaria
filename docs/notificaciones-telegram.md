# Notificaciones Telegram — operación y activación

## Estado y alcance

El primer evento soportado es PAGO_APROBADO. El correo existente no se migra todavía al outbox. Las pruebas locales de interfaz y las pruebas automatizadas no prueban la entrega externa. No se requiere Cloudflare Tunnel para producción.

## Preparación

- Revisar compilación, pruebas y Architecture Quality Gate en develop.
- Verificar las migraciones 042 y 043 en desarrollo y realizar copia de seguridad antes de aplicarlas en producción.
- Confirmar que la base de producción contiene las tres tablas de notificaciones y sus restricciones.
- Publicar mediante el flujo develop a main autorizado.
- Configurar exclusivamente en Render TELEGRAM_ENABLED=true, TELEGRAM_BOT_TOKEN, TELEGRAM_BOT_USERNAME=SemillaGestionBot (sin @), TELEGRAM_WEBHOOK_SECRET (generado con openssl rand -hex 32).
- Mantener NOTIFICACIONES_OUTBOX_ENABLED=false y TELEGRAM_WORKER_ENABLED=false inicialmente.
- No guardar secretos en Git, frontend, capturas o registros.

## Registro del webhook

El destino previsto es https://semilla-api.onrender.com/api/notificaciones/telegram/webhook. Verificar previamente el dominio real y /api/health. Telegram solo admite un webhook por bot; revisar el actual antes de reemplazarlo. No usar el mismo bot simultáneamente para pruebas y producción.

Desde un entorno privado con el token y secreto cargados como variables, utilizar Node.js (sin imprimir credenciales):

~~~js
const token = process.env.TELEGRAM_BOT_TOKEN;
const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
if (!token || !secret) throw Error('Configuración incompleta');
const respuesta = await fetch('https://api.telegram.org/bot'+token+'/setWebhook',{
 method:'POST',headers:{'Content-Type':'application/json'},
 body:JSON.stringify({
  url:'https://semilla-api.onrender.com/api/notificaciones/telegram/webhook',
  secret_token:secret,allowed_updates:['message']
 })
});
const resultado = await respuesta.json();
console.log({ok:resultado.ok === true});
~~~

Consultar getWebhookInfo y verificar URL, errores y pendientes sin imprimir token. No descartar actualizaciones pendientes automáticamente.

## Validación controlada

1. Vincular una cuenta autorizada de prueba. Generar un enlace nuevo, abrir el bot y pulsar Iniciar. No compartir el enlace: es una credencial temporal.
2. Actualizar estado en Mi perfil, copiar el código de confirmación recibido por Telegram (válido cinco minutos) y confirmar desde la sesión autenticada. Comprobar Vinculado y autorizar recepción explícitamente.
3. Verificar que el destinatario y organización son correctos; comprobar que otra cuenta no puede consultar la vinculación.
4. Activar NOTIFICACIONES_OUTBOX_ENABLED=true y TELEGRAM_WORKER_ENABLED=true en Render y verificar el despliegue.
5. Aprobar una solicitud de pago de prueba autorizada, sin efectuar desembolsos reales. Confirmar una notificación ENVIADA, proveedor_mensaje_id y recepción por el usuario.
6. Desactivar autorización y verificar que no se genera otro envío; probar desvinculación.
7. Revisar fallos y pendientes. ENVIADA representa aceptación del proveedor, no lectura por el destinatario.

## Reversión

Desactivar ambas banderas del outbox y worker. Si se necesita detener la vinculación, desactivar TELEGRAM_ENABLED y retirar el webhook con deleteWebhook desde un entorno privado. No borrar tablas ni registros de auditoría. Un envío en curso podría finalizar durante el cambio de configuración. Revisar resultados inciertos antes de cualquier reenvío manual.

## Limitaciones pendientes

La vinculación exige el desafío de confirmación recibido en Telegram y la sesión autenticada de SEMILLA. Si falla el envío del desafío, iniciar una nueva vinculación. La entrega del desafío y la confirmación SQL aún requieren prueba integral. Las pruebas simuladas no certifican atomicidad SQL, aislamiento real ni entrega de Telegram. Probar esos aspectos antes de habilitar el canal para usuarios reales. El worker se ejecuta dentro del backend: si Render suspende la instancia, no procesa la cola hasta reactivarse. No prometer entrega inmediata.
