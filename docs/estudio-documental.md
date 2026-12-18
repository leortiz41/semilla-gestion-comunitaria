# Estudio Documental SEMILLA

Primera ampliación compatible con migración 045: diseño opcional esquema 1, bloques ordenados de campo, texto y separador; ancho de una o dos columnas, alineación, tamaño, negrita, fuente y papel. Las versiones antiguas siguen siendo válidas. Los campos dinámicos deben coincidir exactamente con el catálogo validado y su orden. No se admite HTML ni CSS arbitrario.

## Evaluación técnica
- dnd-kit (MIT): candidato para arrastre accesible, evaluar versión compatible y peso antes de instalar.
- pdfme (MIT): candidato para formatos de posición fija y PDF directo; probar tablas multipágina, fuentes y tamaño de bundle antes de adoptar.
- CSS Grid y motor existente: primera opción para flujo multipágina, sin dependencia nueva.

Pendientes: editor de bloques, formatos múltiples por tipo, renderizado operativo, pruebas visuales y archivo de emisión. No confundir una plantilla publicada con un documento emitido. Mantener ADR-006 y permisos de tenant.

## Criterios de aceptación responsive
Validar en navegador a 320, 390, 768, 1024, 1366 y 1920 px, en vertical y horizontal cuando aplique. Comprobar que no hay desplazamiento horizontal global, que la hoja blanca contiene todos los bloques (incluidos 40 bloques y textos largos), que Carta/A4/Legal modifican la proporción mínima, que el modo ampliado permite volver a Configuración, que las vistas Elementos/Documento/Propiedades conservan el borrador y que publicar e historial funcionan. Revisar teclado, zoom 200% y controles táctiles. La vista previa es continua, no representa todavía la paginación final de impresión. No considerar esta lista ejecutada hasta verificar en navegador.

## Evolución funcional del estudio
- Reordenación directa en hoja mediante arrastre nativo de escritorio, con alternativa Subir/Bajar para pantalla táctil y Alt+flechas para teclado. No es posicionamiento absoluto; conserva flujo de bloques y campos obligatorios. Validar persistencia tras publicar y recargar, arrastre cancelado, documentos antiguos y modo vista previa.
- Siguiente: bloques fotográficos vinculados a evidencias autorizadas, galerías 1/2/3 columnas, pies de foto, antes/después, selección por actividad/proyecto y compresión de imágenes; originales privados en R2, sin URLs arbitrarias ni base64 en JSONB. No usar datos reales en el editor de ejemplo.
- QR: verificación de documento emitido, no de borrador; identificador opaco, revocación, metadatos mínimos sin datos personales, registro de versión y autorización. Evaluar biblioteca QR y pruebas de lectura impresa.
- Renderizado común de vista previa y emisión, paginación, tablas, imágenes, exportación PDF y auditoría; pruebas responsive reales y aislamiento multitenant antes de habilitar emisión.

## Evaluación tecnológica y presupuesto de rendimiento (2026-12-17)
Estado: propuesta de evaluación, no aprobación de nuevas dependencias ni resultados de benchmark.
- Inventario verificado en package.json de develop: Tiptap core/pm/react/starter-kit 3.34.0, ECharts, Lucide React; aprovechar antes de duplicar capacidades. Tiptap OSS MIT: https://tiptap.dev/docs/editor/getting-started/overview. Confirmar uso existente, extensiones y licencias individuales.
- Candidato a prueba de concepto PDF: pdfme (MIT, diseñador y generador, https://pdfme.com/docs/getting-started y https://github.com/pdfme/pdfme/releases). Alternativa de renderizado: @react-pdf/renderer (MIT, https://react-pdf.org/). No instalar dos motores sin necesidad demostrada. Evaluar versiones compatibles, dependencias transitivas, soporte, accesibilidad, paginación, fidelidad de impresión y uso móvil. Mantener modelo documental propio versionado y adaptadores, no persistir estructuras de proveedor sin validación.
- Medir línea base antes de incorporar paquetes: tamaños gzip por chunk Vite, carga inicial y carga del estudio, INP, LCP, CLS, memoria y tiempo de edición. Objetivos provisionales: LCP <=2.5 s, INP <=200 ms, CLS <=0.1 en p75 de navegación representativa; no incrementar JS inicial gzip de módulos ajenos al estudio más de 5% respecto a línea base. Carga diferida de editor/generador.
- Backend: medir p95 de API de catálogo y datos de reporte (objetivo provisional <=500 ms con instancia caliente, carga piloto de 5 usuarios), CPU, RSS, consultas y errores. Medir por separado arranque frío, generación PDF y descarga R2. Casos: 1 página financiera, 10 páginas/20 fotografías, 30 páginas/60 fotografías, concurrencia 1/5/10; objetivos iniciales PDF 10 páginas <=10 s y sin OOM, ajustar según medición de infraestructura real. Limitar concurrencia y tamaño; procesamiento diferido si se excede presupuesto. No ejecutar carga en producción.
- Fotografías: miniaturas bajo demanda, derivados optimizados, preservar originales privados en R2; referencias autorizadas por organización, no URLs arbitrarias ni imágenes base64 persistidas en JSON. QR opaco de documento emitido con metadatos públicos mínimos.
- Gate de adopción: npm ci reproducible y lockfile, auditoría de dependencias/licencias, pruebas funcionales y multitenant, ADR-006, CI, pruebas visuales 320–1920 px y comparación de benchmarks antes/después. Documentar resultados y excepciones explícitamente; no confundir objetivos con mediciones.

## Bloques fotográficos: primera integración
Foto individual, galería de cuatro espacios y comparativa antes/después. Son espacios reutilizables, no imágenes reales; título, ancho, alineación y orden editables. Máximo 12 bloques fotográficos dentro del límite de 40; sin archivos, URLs ni base64 en el esquema. No se ha conectado todavía la selección autorizada de evidencias R2 ni la emisión PDF. Se conserva el esquema 1 y la migración 045. Pruebas de dominio para límites, propiedades extra y campos obligatorios. No se ha ejecutado benchmark de Tiptap/pdfme ni instalado otro motor.

Prueba de impresión del borrador mediante ventana aislada y CSS de impresión, papel/orientación/margen configurables, marca explícita de datos de ejemplo. No emite documentos ni sustituye el motor operativo. Paginación a cargo del navegador; fidelidad y cortes requieren pruebas reales. Sin dependencias nuevas.

## Vista temporal de evidencias reales
Solo en Vista previa, selección de un avance validado de un proyecto autorizado y hasta 12 fotos, asignadas en orden a los espacios. Reutiliza índice y endpoint autenticado de imagen; no usa caché global ni guarda URL/archivo en plantilla. Descarga secuencial, aborta al cambiar selección y revoca Blob URLs. Impresión de prueba deshabilitada mientras se usa Vista previa para no confundir datos de ejemplo con emisión real. No es aún un reporte operativo, no incluye selección multiavance ni optimización de miniaturas. Validar permisos, cambios de selección, sesión, errores R2 y rendimiento real.

## Impresión operativa desde Evidencias
Índice filtrado hasta 200 registros y reporte fotográfico de un avance seleccionado, con hasta 12 imágenes autorizadas, una/dos columnas, estado de revisión y metadatos reales. Usa motor institucional existente y espera decodificación de imágenes antes de imprimir. No usa aún plantilla publicada del Studio ni registra emisión verificable; no publica a donantes. Pruebas manuales pendientes: R2, PDF multipágina, filtros, cambio de avance y permisos. Sin nuevas dependencias ni migración.

## Centro de Reportes 2.0: primera entrega
Filtros exactos por columnas pertinentes, período inclusivo para evidencias, CSV de todos los resultados y límite de 200 filas para impresión. Consolidado de un proyecto con avances validados filtrados, conteos de actividades/avances/fotos y selección de hasta 12 fotografías de varios avances. Descargas autorizadas secuenciales y revocación de URLs temporales. Sin cambios de API, migración ni dependencias. No suma porcentajes o cantidades heterogéneas. Pendiente aplicar plantillas publicadas, pruebas de navegador y benchmarks.

## Primera conexión operativa con Studio
GET /configuracion-institucional/plantillas/informe_evidencias/publicada, limitado a roles internos y permisos de evidencias, devuelve solo configuración y versión de la organización autenticada. Informe fotográfico individual aplica título, color, papel, fuente, orden, bloques, firmas y pie publicados; conserva estado y aviso obligatorio, fotos sobrantes en anexo. Si no hay versión usa formato estándar; si falla consulta bloquea impresión. Estilos compartidos renovados. Consolidado y otros tipos pendientes. No implica emisión oficial verificable. Validar comparación manual con Studio, permisos y PDF real.

## Reportes: resumen ejecutivo y plantilla consolidada
Los tres índices impresos incluyen indicadores calculados sobre el conjunto filtrado, no sobre la página visible. El consolidado reutiliza la plantilla publicada informe_evidencias y el mismo renderizador que el informe individual; mantiene resumen, detalle de avances validados y aviso de alcance fuera de los bloques editables. Identifica la referencia como proyecto, no como folio emitido; el período corresponde a fechas de avances incluidos. Permite actualizar formato sin salir. Si falla consulta bloquea impresión. No agrega dependencias ni migraciones. Pendientes: XLSX, PDF nativo, pruebas visuales y rendimiento.

## Catálogo y selección visual
Acceso independiente al consolidado con permisos de evidencias; el CSV de ese acceso sigue siendo índice filtrado, no documento fotográfico. Miniaturas locales de seis fotos por página, descargas autorizadas secuenciales, cancelación y revocación de URLs; orden por botones accesibles. Las miniaturas requieren descargar originales (no existe endpoint optimizado); la selección final mantiene límite de 12. Pendiente medir memoria y latencia, validar navegador y evaluar ExcelJS con lockfile generado por npm y auditoría. No se instala una dependencia sin lockfile.
