# Notificaciones internas de Proyectos

Usan las migraciones 042 y 044 existentes. Los eventos de asignación, revisión de avances y cierre se activan con `NOTIFICACIONES_INTERNAS_ENABLED=true`. No dependen de Telegram.

- Asignación: avisa al nuevo responsable activo con acceso efectivo a Proyectos, salvo autoasignación; editar sin cambiar responsable no duplica el aviso.
- Finalización: avisa a responsables de actividades no canceladas y autores de avances validados con acceso efectivo; no avisa al actor. Una reapertura seguida de otra finalización crea un nuevo aviso.
- Vencimientos: activar además `NOTIFICACIONES_VENCIMIENTOS_ENABLED=true` y reiniciar el backend. El worker consulta al iniciar y cada 15 minutos. Usa fecha civil de Honduras; hoy y los próximos tres días generan aviso por vencer, fechas anteriores generan aviso vencido. Una notificación por responsable, actividad, fase y fecha límite, incluso con varias instancias. Solo actividades planificadas o en proceso en proyectos planificados o en ejecución. No genera avisos para usuarios inactivos, sin acceso efectivo o con perfil de donante/consulta.

El worker no se ejecuta con el backend apagado o suspendido. Antes de habilitarlo, revisar las actividades históricas vencidas, pues pueden producir notificaciones en el primer ciclo. Desactivar la bandera de vencimientos detiene nuevas ejecuciones tras reiniciar; no elimina notificaciones existentes.

## Acceso desde la campana

La bandeja resuelve las referencias de los últimos 30 avisos con los permisos vigentes de la cuenta y dentro de su organización. También funciona con los avisos anteriores que conservan una referencia válida. No requiere migraciones nuevas.

- En asignaciones, vencimientos y revisiones de avances, **Ver proyecto** abre el proyecto indicado, selecciona **Ejecución** y enfoca la tarjeta de la actividad. La campana muestra los nombres actuales de actividad, proyecto y comunidad.
- En un aviso de cierre se abre el **Resumen** del proyecto finalizado, aunque la lista esté filtrada por proyectos en curso.
- Si la actividad fue reasignada, el aviso de asignación o vencimiento del responsable anterior queda sin enlace ni nombres. Lo mismo ocurre si se revoca el acceso o desaparece la referencia.
- **Volver a proyectos** devuelve a la lista. La selección de la campana es temporal. Recargar la página o entrar desde el menú abre la lista habitual.

## Validación local
1. Asignar una actividad a otra cuenta de la misma organización. Verificar campana y editar sin cambiar responsable.
2. Configurar una actividad con fecha límite dentro de tres días o en el pasado, habilitar el worker y comprobar que no duplica al reiniciar.
3. Finalizar un proyecto que cumple todos los requisitos de cierre; verificar aviso a responsables.
4. Ejecutar `node --import tsx --test tests/notificaciones-proyectos-integration.test.ts` y después la suite completa, compilación y quality gate.
5. Como CAMPO, abrir desde el Dashboard un aviso de la segunda actividad de un proyecto. Verificar el nombre y la comunidad, la pestaña Ejecución y el foco en la tarjeta correcta. Abrir otro aviso del mismo proyecto y otro de un proyecto diferente. Comprobar que la selección cambia en cada clic.
6. Volver al listado, abrir un proyecto manualmente y verificar que inicia en Resumen. Reasignar la actividad desde otra cuenta y actualizar la campana del responsable anterior para comprobar que el aviso ya no ofrece el acceso.
