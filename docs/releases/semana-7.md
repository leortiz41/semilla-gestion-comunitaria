# Notas de publicación — semana-7

**Estado:** borrador para revisión; no representa una publicación productiva.  
**Objetivo:** calidad comprobable y tercer flujo funcional verificable.

## Calidad y pruebas

- Estrategia por focos de riesgo y niveles de prueba: `docs/pruebas.md`.
- Pruebas del dominio para reglas de Proyectos y cuentas, autorización por rol y organización.
- Pruebas monetarias unitarias y sobre PostgreSQL embebido para importes, presupuesto, saldo, sobrepagos y abonos.
- E2E a nivel API del flujo HU-12 de Proyectos: registrar, enviar, revisar, validar, corregir y consultar resultados con roles independientes.
- Nuevo workflow `Calidad verificable - Semana 7` en cada `push` y `pull_request`, con compilación y pruebas.

## Controles relevantes

- Los cambios de permisos se recalculan desde PostgreSQL y están aislados por organización.
- Los importes financieros se comparan en centavos enteros, con límites y casos extremos cubiertos.
- No se incluyen credenciales ni datos reales de producción en las pruebas.

## Condiciones obligatorias de publicación

- [ ] Validación automática en verde sobre el commit exacto del PR.
- [ ] Configuración de protección efectiva de `main` y checks exigidos.
- [ ] Tercer flujo de Pagos verificado E2E con dos actores, autorización, monto, auditoría y datos de dos organizaciones.
- [ ] PR específico revisado y fusionado en `main`.
- [ ] Pruebas de humo en el frontend y backend productivos.
- [ ] Sincronización del lockfile frontend para instalación reproducible o excepción transitoria aprobada.
- [ ] Etiqueta y release `semana-7` creados sobre el SHA publicado de `main`.

## Referencias

- [Estrategia](../pruebas.md).
- [Bitácora](../bitacora/semana-7.md).
- [Descripción y pendientes del flujo de Pagos](../modulo-pagos-proveedores-contratistas.md).

**No publicar ni etiquetar `develop` como producción sin verificar los controles anteriores.**
