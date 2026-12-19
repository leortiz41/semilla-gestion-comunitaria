# Recuperación de contraseña en SEMILLA

## Activación en desarrollo

1. Aplicar `database/sql/048_recuperacion_contrasena.sql` en la **base de desarrollo** antes de iniciar el backend actualizado. La migración añade versión de credenciales, tokens de recuperación y límites persistentes. No elimina datos existentes.
2. En Resend, verificar el dominio remitente (DNS) y crear una API key limitada al envío. Desactivar el rastreo de enlaces y aperturas para los correos de recuperación; jamás compartir enlaces de recuperación ni registrar su contenido en herramientas de monitoreo.
3. Configurar `backend/.env` local (NO subirlo a GitHub). Para un correo de prueba, utilizar el destinatario autorizado por Resend; para usuarios reales, usar dominio remitente verificado.

```dotenv
RECUPERACION_ENABLED=true
RECUPERACION_ORIGEN=http://localhost:5173
FRONTEND_URL=http://localhost:5173
RESEND_API_KEY=<clave privada de Resend>
RESEND_FROM=SEMILLA <correo@dominio-verificado>
```

En producción, el origen debe usar HTTPS y coincidir con un origen permitido de `FRONTEND_URL`. Mantener el indicador desactivado hasta verificar dominio, envío, recuperación y revocación en un entorno de ensayo. La configuración de recuperación es independiente de las notificaciones de pagos.

## Flujo

- El usuario elige «¿Olvidaste tu contraseña?» e ingresa el correo registrado.
- La API responde de forma genérica con 202 para cuentas existentes, desconocidas, inactivas o no elegibles. Se limita a 3 solicitudes por correo y 12 por IP por 15 minutos, y 20 intentos de restablecimiento por IP. El envío ocurre después de la respuesta; no hay garantía de entrega ni cola de reintentos.
- Los tokens aleatorios de 256 bits se almacenan como hash SHA-256 y caducan a los 15 minutos. El enlace usa un fragmento URL que la interfaz retira al abrirlo. El token no debe guardarse en almacenamiento persistente.
- Solo se recupera una cuenta activa y de organización activa. No se recuperan cuentas ambiguas ni de superadministración por esta vía.
- El restablecimiento consume todos los enlaces vigentes de la cuenta, actualiza el hash y registra la operación en auditoría. El trigger de PostgreSQL revoca las sesiones de renovación y aumenta la versión de credenciales; el middleware rechaza los JWT antiguos. El cambio administrativo de correo, contraseña u organización también los invalida.
- El usuario vuelve a iniciar sesión manualmente. Ante problemas de entrega, el administrador autorizado conserva el procedimiento existente de acceso temporal.

## Comprobaciones

```bash
cd backend
npm run test:expedientes
npm run build
npm run arquitectura:gate
npm run arquitectura:gate:test
cd ../frontend
npm test
npm run build
```

Las pruebas automatizadas usan PostgreSQL embebido y proveedor de correo simulado. Para la aceptación manual, verificar recepción real, enlace expirado, segundo uso rechazado, cierre de una segunda sesión y entrada con la contraseña nueva. Probar también la configuración sin Resend. No activar Google ni segundo factor en este cambio.

## Plantillas institucionales

Los dos correos de autenticación incluyen HTML y texto plano. El diseño es compartido en
`backend/src/shared/correo/plantilla-institucional.ts`; el contenido de recuperación
pertenece al módulo de autenticación. El saludo usa el nombre visible del perfil
cuando existe (migración 037) y es genérico en caso contrario. El nombre se escapa en HTML.
El icono público de SEMILLA usa una URL fija sin datos de usuario; el correo sigue
siendo legible si el cliente bloquea imágenes. Los botones, enlaces de respaldo y
centro de ayuda se construyen usando el origen de recuperación validado.

En Render, antes de activar esta función en producción, comprobar:

```dotenv
RECUPERACION_ORIGEN=https://semillagestion.app
RECUPERACION_ENABLED=true
RESEND_FROM=SEMILLA <notificaciones@mail.semillagestion.app>
```

El origen debe estar también en `FRONTEND_URL`. Verificar que el seguimiento de
clics y aperturas de Resend siga desactivado. La URL de recuperación no debe
compartirse ni aparecer en capturas. La notificación de contraseña actualizada
no contiene ningún token. Los pagos conservan su formato de texto actual.
