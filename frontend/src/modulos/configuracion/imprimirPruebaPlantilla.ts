export function imprimirPruebaPlantilla(hoja:HTMLElement,papel:unknown,horizontal:boolean,margen:unknown){
 const vista=window.open('','_blank');
 if(!vista)throw Error('Permití las ventanas emergentes para abrir la prueba de impresión.');
 try{
  vista.opener=null;
  const doc=vista.document;doc.title='SEMILLA · Prueba de plantilla';doc.documentElement.lang='es';
  const meta=doc.createElement('meta');meta.name='referrer';meta.content='no-referrer';doc.head.append(meta);
  const size=papel==='LETTER'?'letter':papel==='LEGAL'?'legal':'A4';
  const mm=typeof margen==='number'&&Number.isFinite(margen)?Math.max(8,Math.min(35,margen)):15;
  const css=doc.createElement('style');
  css.textContent=`@page{size:${size} ${horizontal?'landscape':'portrait'};margin:${mm}mm}*{box-sizing:border-box}body{margin:0;color:#25352b;font-family:Arial,sans-serif}article{display:block!important;width:100%!important;max-width:none!important;min-height:0!important;height:auto!important;padding:0!important;border-top:4px solid;overflow-wrap:anywhere}article>img{display:block;max-width:75px;max-height:75px;object-fit:contain;margin:8px auto}article>strong,article>small,article>h3{display:block;text-align:center;margin:8px 0}.estudio-hoja-bloques{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.estudio-hoja-bloques>div{padding:5px;border-bottom:1px solid #ddd;min-width:0;break-inside:avoid}.estudio-fotografico__grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.estudio-fotografico__grid[data-columnas="1"]{grid-template-columns:1fr}figure{margin:0;break-inside:avoid}.estudio-fotografico__marco{display:flex;flex-direction:column;align-items:center;justify-content:center;aspect-ratio:4/3;border:1px dashed #aaa;color:#53685a;font-size:10pt}.estudio-fotografico figcaption,.estudio-fotografico small{font-size:9pt}.plantillas-editor__firmas{display:flex;flex-wrap:wrap;gap:15px;margin-top:25px;break-inside:avoid}.plantillas-editor__firmas span{flex:1;border-top:1px solid;text-align:center;padding-top:5px}footer{text-align:center;margin-top:16px;font-size:10pt}.aviso{font-weight:bold;text-align:center;border:1px solid #777;padding:8px;margin:0 0 12px}nav{display:flex;gap:8px;padding:12px}button{padding:10px;cursor:pointer}@media screen{body{max-width:1000px;margin:auto;padding:20px}}@media print{nav{display:none}}`;
  doc.head.append(css);
  const copia=doc.importNode(hoja,true);
  copia.querySelectorAll('[draggable],[role="button"],[tabindex],[aria-pressed],[data-destino]').forEach(el=>{for(const a of ['draggable','role','tabindex','aria-pressed','data-destino'])el.removeAttribute(a);});
  const aviso=doc.createElement('p');aviso.className='aviso';aviso.textContent='PRUEBA DE PLANTILLA · DATOS DE EJEMPLO · NO ES DOCUMENTO EMITIDO';
  const nav=doc.createElement('nav');const imprimir=doc.createElement('button');imprimir.textContent='Imprimir / Guardar PDF';imprimir.onclick=()=>vista.print();const cerrar=doc.createElement('button');cerrar.textContent='Cerrar';cerrar.onclick=()=>vista.close();nav.append(imprimir,cerrar);doc.body.replaceChildren(nav,aviso,copia);vista.focus();
 }catch(e){vista.close();throw e;}
}
