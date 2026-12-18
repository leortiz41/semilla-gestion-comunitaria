# Estudio Documental SEMILLA

Primera ampliación compatible con migración 045: diseño opcional esquema 1, bloques ordenados de campo, texto y separador; ancho de una o dos columnas, alineación, tamaño, negrita, fuente y papel. Las versiones antiguas siguen siendo válidas. Los campos dinámicos deben coincidir exactamente con el catálogo validado y su orden. No se admite HTML ni CSS arbitrario.

## Evaluación técnica
- dnd-kit (MIT): candidato para arrastre accesible, evaluar versión compatible y peso antes de instalar.
- pdfme (MIT): candidato para formatos de posición fija y PDF directo; probar tablas multipágina, fuentes y tamaño de bundle antes de adoptar.
- CSS Grid y motor existente: primera opción para flujo multipágina, sin dependencia nueva.

Pendientes: editor de bloques, formatos múltiples por tipo, renderizado operativo, pruebas visuales y archivo de emisión. No confundir una plantilla publicada con un documento emitido. Mantener ADR-006 y permisos de tenant.

## Criterios de aceptación responsive
Validar en navegador a 320, 390, 768, 1024, 1366 y 1920 px, en vertical y horizontal cuando aplique. Comprobar que no hay desplazamiento horizontal global, que la hoja blanca contiene todos los bloques (incluidos 40 bloques y textos largos), que Carta/A4/Legal modifican la proporción mínima, que el modo ampliado permite volver a Configuración, que las vistas Elementos/Documento/Propiedades conservan el borrador y que publicar e historial funcionan. Revisar teclado, zoom 200% y controles táctiles. La vista previa es continua, no representa todavía la paginación final de impresión. No considerar esta lista ejecutada hasta verificar en navegador.
