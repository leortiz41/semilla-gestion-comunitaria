// Estilos exclusivos de la ventana documental; no se aplican al DOM de SEMILLA.
const estilosDocumento = "*{box-sizing:border-box}body{margin:0;background:#e9ede9;color:#111;font:10pt Arial,sans-serif}.documento-barra{display:flex;gap:12px;justify-content:center;padding:16px;flex-wrap:wrap}.documento-barra button{font:inherit;font-weight:bold;padding:10px 16px;border:1px solid #355c3a;border-radius:6px;background:#355c3a;color:white;cursor:pointer}.documento-barra button+button{background:white;color:#355c3a}.semilla-reporte-impreso{background:white;max-width:216mm;margin:0 auto 24px;padding:15mm;min-height:250mm;overflow-wrap:anywhere}.semilla-reporte-impreso header{display:flex;align-items:center;gap:12pt;border-bottom:1pt solid #355c3a;padding-bottom:8pt}.semilla-reporte-impreso header img{max-width:70pt;max-height:50pt;object-fit:contain}.semilla-reporte-impreso h1{font-size:16pt;margin:0}.semilla-reporte-impreso h2{font-size:12pt;margin:4pt 0}.semilla-reporte-impreso table{width:100%;border-collapse:collapse;table-layout:auto}.semilla-reporte-impreso thead{display:table-header-group}.semilla-reporte-impreso tr{break-inside:avoid}.semilla-reporte-impreso td,.semilla-reporte-impreso th{border:0.5pt solid #aaa;padding:4pt;text-align:left;overflow-wrap:anywhere}.semilla-reporte-impreso footer{margin-top:12pt;font-size:9pt;color:#555}.documento-datos{display:grid;grid-template-columns:35% 65%;margin:12pt 0}.documento-datos dt,.documento-datos dd{margin:0;padding:6pt;border-bottom:0.5pt solid #ddd;overflow-wrap:anywhere}.documento-datos dt{font-weight:bold}.documento-firmas{display:flex;gap:30pt;margin-top:48pt;break-inside:avoid}.documento-firmas span{flex:1;border-top:1pt solid #333;padding-top:6pt;text-align:center}\n@page{margin:15mm}\n@media print{body{background:white;margin:0}.documento-barra{display:none!important}.semilla-reporte-impreso{max-width:none;min-height:0;margin:0;padding:0}}\n";
export default estilosDocumento+`\n.documento-resumen{margin:12pt 0 18pt;break-inside:avoid}.documento-contexto{font-size:9pt;color:#52635b}.documento-indicadores{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8pt}.documento-indicadores>div{padding:10pt;border:0.5pt solid #d5dfd8;border-left:3pt solid var(--documento-acento);background:#f5f8f6;break-inside:avoid}.documento-indicadores strong{display:block;font-size:20pt;color:var(--documento-acento);line-height:1.2}.documento-indicadores span{display:block;font-size:9pt;color:#42534a;margin-top:4pt}\n\n.semilla-reporte-impreso{--documento-acento:#286b48;line-height:1.45}.semilla-reporte-impreso header{border-bottom:3pt solid var(--documento-acento);padding-bottom:14pt;margin-bottom:12pt}.semilla-reporte-impreso h1{font-size:13pt;color:#52635b}.semilla-reporte-impreso h2{font-size:22pt;line-height:1.15;color:var(--documento-acento);margin:7pt 0 0}.semilla-reporte-impreso h3{color:var(--documento-acento);font-size:13pt;margin:18pt 0 7pt;break-after:avoid}.documento-emision{font-size:8.5pt;color:#52635b;border-bottom:1px solid #dce5df;padding-bottom:8pt}.semilla-reporte-impreso th{background:#edf3ef;color:#234c36;font-weight:700}.semilla-reporte-impreso td,.semilla-reporte-impreso th{border:0;border-bottom:.5pt solid #d5dfd8;padding:7pt 5pt}.semilla-reporte-impreso tbody tr:nth-child(even){background:#f6f8f6}.semilla-reporte-impreso footer{border-top:1pt solid var(--documento-acento);padding-top:8pt}.documento-bloques{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10pt}.documento-bloque{min-width:0;break-inside:avoid}.documento-bloque strong{display:block;color:var(--documento-acento);font-size:.85em}.documento-bloque p{margin:3pt 0;white-space:pre-wrap}.documento-bloque hr{border:0;border-top:1pt solid #cbd9d0}.documento-galeria figure{border:1px solid #dce5df;padding:5pt}.documento-galeria figcaption{color:#42534a}.semilla-reporte-impreso table{font-size:9pt}@media print{.semilla-reporte-impreso{print-color-adjust:exact;-webkit-print-color-adjust:exact}}\n\n.documento-ficha-familia{gap:6pt 12pt}.documento-ficha-familia .documento-bloque{padding:4pt 0;border-bottom:.5pt solid #d5dfd8}.documento-ficha-familia .documento-bloque p{line-height:1.3}.documento-ficha-foto{margin:4pt 0}.documento-ficha-foto img{display:block;width:100%;height:110pt;object-fit:contain;background:#f4f4f4}.documento-galeria{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12pt}.documento-galeria[data-columnas="1"]{grid-template-columns:minmax(0,1fr)}.documento-galeria figure{margin:0;break-inside:avoid;min-width:0}.documento-galeria img{display:block;width:100%;height:140pt;object-fit:contain;background:#f4f4f4}.documento-galeria[data-columnas="1"] img{height:240pt}.documento-galeria figcaption{font-size:9pt;margin:4pt 0 8pt}.documento-barra button:disabled{opacity:.5;cursor:wait}\n
.semilla-reporte-impreso .documento-cartera :is(th,td):last-child{text-align:right;font-variant-numeric:tabular-nums}
.semilla-reporte-impreso .documento-cartera th{background:#174d40;color:white}
.semilla-reporte-impreso .documento-cartera td{font-size:8.5pt}
.documento-portada{--u:var(--unidad);display:flex;flex-direction:column;min-height:var(--alto-util);break-after:page;color:#143e36;line-height:1.3}
.portada-marca,.documento-continuacion{display:flex;align-items:center;gap:4mm}
.portada-marca{padding-bottom:calc(2 * var(--u));font-size:9pt;color:#52665f}
.portada-marca img{max-width:35mm;max-height:calc(5 * var(--u));object-fit:contain}
.portada-marca strong{font-size:14pt;color:#173f39}
.portada-marca span{margin-left:auto;letter-spacing:2pt;font-weight:bold;font-size:9pt}
.documento-portada small{display:block;font-size:8pt;letter-spacing:1pt;font-weight:bold;text-transform:uppercase;color:#48685f;margin-bottom:1mm}
.portada-titulo{background:linear-gradient(145deg,#e2f0e7,#fff5db);padding-top:calc(4 * var(--u));border-top:3pt solid var(--documento-acento)}
.portada-titulo>*:not(svg):not(img){margin-left:7mm;margin-right:7mm}
.portada-titulo small{letter-spacing:2pt}
.portada-titulo h1{font: bold var(--titulo)/1.08 Georgia,serif;color:#0d4037;letter-spacing:-.8pt;margin-block:var(--u)}
.portada-titulo h2{font-size:15pt;margin-block:1mm}
.portada-titulo p{font-size:11pt;margin-block:1mm 0}
 .portada-con-foto{position:relative;isolation:isolate;padding-bottom:var(--paisaje)}
.portada-fondo,.portada-con-foto:before{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-2}
.portada-con-foto:before{content:"";background:linear-gradient(105deg,rgba(251,252,245,.97) 0%,rgba(251,252,245,.89) 43%,rgba(251,252,245,.05) 100%);z-index:-1}
.portada-con-foto>*:not(img){max-width:66%;text-shadow:0 0 4px white}
.portada-paisaje{width:100%;height:var(--paisaje);display:block}
.portada-cartera{margin-top:auto;padding:calc(2 * var(--u)) 0}
.portada-cifras{display:grid;grid-template-columns:1fr 1.15fr 1.75fr;padding:var(--u) 0}
.portada-cifras>div+div{border-left:1pt solid #ceddd5;padding-left:4mm}
.portada-cifras strong{font-size:19pt;letter-spacing:-.4pt;font-variant-numeric:tabular-nums}
.portada-cartera h3{font-size:12pt;margin:calc(2 * var(--u)) 0 var(--u);border-top:1px solid #ceddd5;padding-top:calc(2 * var(--u));color:#183e35}
.portada-estado{display:grid;grid-template-columns:28% 1fr 9%;align-items:center;margin:var(--u) 0}
.portada-estado span:first-letter{text-transform:uppercase}
.portada-estado b{text-align:right}
.portada-estado>div{background:#edf3ef}
.portada-estado>div>div{border-top:6pt solid var(--documento-acento)}
.portada-datos{display:grid;grid-template-columns:1fr 1fr;gap:6mm;border-top:1.5pt solid #174d40;padding:calc(2 * var(--u)) 0;margin-top:auto}
.portada-pie{font-size:8pt;color:#51635f}
.documento-continuacion{justify-content:space-between;border-bottom:1.5pt solid var(--documento-acento);padding-bottom:3mm;font-size:9pt}
@media screen{
 .documento-portada{margin-bottom:calc(2 * var(--margen) + 18px);position:relative}
 .documento-portada:after{content:"";position:absolute;top:calc(100% + var(--margen));left:calc(-1 * var(--margen));right:calc(-1 * var(--margen));height:18px;background:#e9ede9;box-shadow:inset 0 2px 4px #17251f14}
}

.documento-finanzas-cifras{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6pt;margin:10pt 0;break-inside:avoid}
.documento-finanzas-cifras>div{padding:7pt 9pt;border-left:3pt solid var(--documento-acento);background:#f3f7f3;min-width:0}
.documento-finanzas-cifras span{display:block;font-size:8pt;color:#52635b}
.documento-finanzas-cifras strong{display:block;font-size:12pt;color:var(--documento-acento);font-variant-numeric:tabular-nums}
.documento-finanzas table{table-layout:fixed;font-size:8pt}
.documento-finanzas th{background:#174d40;color:white}
.documento-finanzas td,.documento-finanzas th{padding:5pt 3pt}
.documento-finanzas-numero{text-align:right!important;font-variant-numeric:tabular-nums}
.documento-finanzas>p{font-size:9pt;color:#52635b}
`;
