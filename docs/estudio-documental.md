# Estudio Documental SEMILLA

Primera ampliación compatible con migración 045: diseño opcional esquema 1, bloques ordenados de campo, texto y separador; ancho de una o dos columnas, alineación, tamaño, negrita, fuente y papel. Las versiones antiguas siguen siendo válidas. Los campos dinámicos deben coincidir exactamente con el catálogo validado y su orden. No se admite HTML ni CSS arbitrario.

## Evaluación técnica
- dnd-kit (MIT): candidato para arrastre accesible, evaluar versión compatible y peso antes de instalar.
- pdfme (MIT): candidato para formatos de posición fija y PDF directo; probar tablas multipágina, fuentes y tamaño de bundle antes de adoptar.
- CSS Grid y motor existente: primera opción para flujo multipágina, sin dependencia nueva.

Pendientes: editor de bloques, formatos múltiples por tipo, renderizado operativo, pruebas visuales y archivo de emisión. No confundir una plantilla publicada con un documento emitido. Mantener ADR-006 y permisos de tenant.
