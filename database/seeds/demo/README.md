# SEMILLA — carga de datos ficticios para demostración (v1)

Estos scripts sirven para poblar la organización **Demo Organización** sin utilizar
datos de beneficiarios, donantes o proveedores reales. No son migraciones y no se
ejecutan automáticamente en despliegues.

## Antes de ejecutar

1. En Neon, selecciona el proyecto SEMILLA, la base correcta y **primero una
   rama de prueba**. Verifica que la rama tenga las migraciones vigentes.
2. Ejecuta esta consulta **de solo lectura** en el SQL Editor:

   ```sql
   SELECT id, nombre, slug, activo, moneda
   FROM organizaciones
   WHERE lower(btrim(nombre)) IN ('demo organizacion', 'demo organización');
   ```

   Debe corresponder a la organización de demostración activa, en HNL.
   Los tres scripts usan por defecto el slug `demo-organizacion`.
   Si la consulta muestra otro slug para la misma organización DEMO, modifica
   exclusivamente `v_slug` al inicio de cada script. Nunca lo sustituyas por
   el slug de una ONG real. La carga aborta si el nombre, estado o moneda
   no coinciden.

3. Confirma qué usuario de prueba debe recibir las solicitudes y los avances:

   ```sql
   SELECT u.email, string_agg(DISTINCT r.nombre, ', ') AS roles
   FROM usuarios u
   JOIN organizaciones o ON o.id=u.organizacion_id
   JOIN usuarios_roles ur ON ur.usuario_id=u.id
   JOIN roles r ON r.id=ur.rol_id AND r.activo
   WHERE o.slug='demo-organizacion'
     AND lower(btrim(o.nombre)) IN ('demo organizacion','demo organización')
     AND u.activo
   GROUP BY u.email
   ORDER BY u.email;
   ```

   Crea o habilita mediante SEMILLA, si hace falta, una cuenta CAMPO y una
   cuenta ADMINISTRADOR o COORDINADOR de demostración. No se generan contraseñas.
   Es recomendable usar una cuenta CAMPO con Telegram autorizado.
   En los archivos 02 y 03 puedes indicar el **mismo correo de la cuenta
   existente** en `v_actor_email` (en la copia del SQL Editor, no en el repo).
   Si lo dejas vacío, se selecciona automáticamente un usuario activo con
   permisos efectivos, dando preferencia a CAMPO. Si no existe una cuenta
   elegible, el script aborta. Si has cambiado el slug, aplica también ese
   cambio a la consulta de verificación.

4. Conserva un punto de recuperación antes de repetir la operación en
   producción. Confirma que la rama seleccionada es la prevista.

## Ejecución en Neon

Abre cada archivo SQL, copia **todo** su contenido en el SQL Editor
y ejecuta en orden. Espera la confirmación de cada uno antes del siguiente.

- [01 — Datos base](01_datos_base_demo.sql): 2 zonas, 2 comunidades con
  diagnóstico, visión, metas y capacidades; 3 familias con 9 integrantes.
- [02 — Proyectos](02_proyectos_demo.sql): 2 proyectos, 2 fichas de donantes,
  2 brigadas, 6 actividades con responsables/metas/pesos, 3 evaluaciones
  familiares y asignaciones de brigada.
- [03 — Gestión operativa](03_gestion_operativa_demo.sql): 2 proveedores,
  2 personas contratadas, 2 borradores de avance y 4 solicitudes de pago.

Cada script es transaccional y usa IDs derivados del identificador de la
organización, más una marca de carga en bitácora con origen SQL y sin atribuir
la ejecución a una persona. Un fallo revierte el paso completo; los pasos
anteriores ya confirmados permanecen. Si el editor deja una transacción
abortada, ejecuta `ROLLBACK;` antes de reintentar. La segunda ejecución de
un paso ya aplicado no modifica ni recrea registros, incluso si se editaron
o eliminaron desde la aplicación. Si un identificador o relación requerida
colisiona o se movió, se aborta en lugar de sobrescribir. No borres las marcas
de carga para repetir la semilla.

El conjunto incluye dos proyectos en ejecución:

| Proyecto | Presupuesto asignado (HNL) | Actividades | Solicitudes iniciales |
| --- | ---: | ---: | ---: |
| DEMO · Viviendas dignas Agua Clara | 180,000 | 3 | 54,000 |
| DEMO · Aula y aprendizaje Colina Verde | 95,000 | 3 | 35,000 |
| Total | 275,000 | 6 | 89,000 |

El total de solicitudes no representa dinero entregado ni comprometido
hasta que se apruebe. Tampoco se registran fondos recibidos de donantes.
La vivienda usa el tipo histórico `vivienda` porque es el que reconoce
el módulo de asignación de viviendas.

## Demostración desde SEMILLA

1. **Comunidades:** buscar `DEMO`; abrir Agua Clara y Colina Verde y revisar
   diagnóstico, visión y metas. Las ubicaciones son ficticias.
2. **Familias:** consultar los tres hogares y sus integrantes, abrir
   evaluaciones, revisar su condición de vivienda y registrar la decisión
   de revisión desde la interfaz. Las dos familias de Agua Clara ya están
   relacionadas con el proyecto de vivienda y su brigada.
3. **Donantes:** abrir las dos fichas y sus brigadas, revisar las relaciones
   con proyectos y los compromisos ficticios de recursos. No se asocian
   automáticamente cuentas DONANTE; vincula una cuenta de demostración
   desde la aplicación si deseas probar el portal.
4. **Proyectos:** consultar planificación y presupuesto; cada proyecto suma
   100% de ponderación y tiene tres actividades. Desde la cuenta responsable,
   abre un avance BORRADOR, adjunta una fotografía de prueba propia, marcada
   DEMO, y envíalo a revisión. Validarlo como Coordinador/Administrador
   genera el resultado consolidado real del flujo.
5. **Pagos:** revisar los proveedores y las contrataciones. Con el usuario
   autorizado, aprobar o rechazar las solicitudes ficticias. Por ejemplo,
   aprobar `DEMO | Compra de cemento, bloque y láminas` por L 42,000.
   Si la cuenta solicitante tiene Telegram vinculado y consentido, la
   configuración de producción está activa y el trabajador procesa la
   cola, se debe generar el aviso de aprobación.
6. **Desembolsos:** registrar, para la solicitud de L 42,000, un abono
   ficticio de L 15,000; referencia `DEMO-SIN-TRANSFERENCIA-001`.
   No ejecutar ninguna transferencia bancaria real. Si se desea probar
   confirmación, cargar un documento de prueba con una marca visible
   «SIMULACIÓN — SIN VALIDEZ FINANCIERA» y seguir las validaciones de la app.
7. **Reportes y Dashboard:** consultar los proyectos, los estados y el
   presupuesto. El avance validado y los desembolsos se reflejarán después
   de realizar las operaciones correspondientes en SEMILLA.

## Alcance y seguridad

Los scripts no crean usuarios, no amplían permisos, no tocan otros tenants,
no insertan archivos inexistentes en R2, no simulan aprobaciones,
desembolsos registrados/confirmados ni notificaciones. El registro de pagos
y la revisión de avances y evaluaciones se prueban desde la aplicación.
Los únicos usuarios referenciados son cuentas activas de la Demo Organización.
Los correos de donantes/proveedores son de prueba bajo `example.invalid`.
No se utiliza identidad nacional ni información bancaria. Los nombres y
los valores son ilustrativos; no representan personas ni negocios reales.

## Validación técnica

Con las dependencias del backend instaladas, desde la raíz del repositorio:

```bash
node backend/tools/validar-seed-demo.mjs
```

El verificador utiliza PostgreSQL embebido (PGlite, disponible en las
dependencias de desarrollo transitivas de Prisma) **en memoria**; no se
conecta a Neon ni necesita `.env`. Ejecuta todas las migraciones SQL
versionadas, crea tenants y actores ficticios, aplica la carga, comprueba
cantidades, orden, idempotencia, preservación de cambios y aislamiento.
La verificación local no garantiza que todas las migraciones estén
aplicadas en la rama de Neon que selecciones: valida primero en prueba.
