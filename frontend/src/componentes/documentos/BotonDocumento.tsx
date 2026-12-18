import type {Formato} from './tiposPlantilla';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {flushSync} from 'react-dom';
import {useIdentidadDocumental} from '../../contextos/IdentidadDocumental';
import estilosDocumento from '../../estilos/componentes/documentos';
import '../../estilos/componentes/botonDocumento.css';

export default function BotonDocumento({titulo,etiqueta,disabled,children,formato,version}:{titulo:string;etiqueta:string;disabled?:boolean;children:ReactNode;formato?:Formato;version?:number}){
 const identidad=useIdentidadDocumental();
 const [emitido,setEmitido]=useState<string|null>(null);
 const [error,setError]=useState('');
 const contenido=useRef<HTMLElement|null>(null);
 const ventana=useRef<Window|null>(null);
 useEffect(()=>()=>{ventana.current?.close();},[]);
 function imprimir(){
  if(!identidad)return;
  setError('');
  ventana.current?.close();
  const vista=window.open('','_blank');
  if(!vista){setError('El navegador bloqueó la vista previa. Permití las ventanas emergentes de SEMILLA e intentá nuevamente.');return;}
  ventana.current=vista;
  try{
   vista.opener=null;
   flushSync(()=>setEmitido(new Date().toLocaleString('es-HN')));
   if(!contenido.current)throw new Error('Documento no disponible');
   const doc=vista.document;
   doc.documentElement.lang='es';
   doc.title=titulo+' | SEMILLA';
   const meta=doc.createElement('meta');meta.name='referrer';meta.content='no-referrer';doc.head.append(meta);
   const estilo=doc.createElement('style');const elegido=formato?.diseno?.papel??identidad.papel;const papel=elegido==='A4'?'A4':elegido==='LEGAL'?'legal':'letter';
   const horizontal=(formato?.diseno?.orientacion??identidad.orientacion)==='landscape';
   const margen=formato?.diseno?.margen??(typeof identidad.margenMm==='number'&&Number.isFinite(identidad.margenMm)?Math.min(35,Math.max(8,identidad.margenMm)):15);
   const ancho=papel==='A4'?(horizontal?297:210):papel==='legal'?(horizontal?356:216):(horizontal?279:216);
   const alto=papel==='A4'?(horizontal?210:297):papel==='legal'?(horizontal?216:356):(horizontal?216:279);
   estilo.textContent=estilosDocumento+`\n@media screen{.semilla-reporte-impreso{max-width:${ancho}mm;min-height:${alto}mm;padding:${margen}mm}}\n@page{size:${papel} ${horizontal?'landscape':'portrait'};margin:${margen}mm}`;doc.head.append(estilo);
   const copia=doc.importNode(contenido.current,true);
   copia.removeAttribute('hidden');
   copia.querySelectorAll('img').forEach((img,i)=>{const original=contenido.current?.querySelectorAll('img')[i];if(original)img.src=original.src;});
   const barra=doc.createElement('nav');barra.className='documento-barra';
   const imprimir=doc.createElement('button');imprimir.type='button';imprimir.textContent='Imprimir / Guardar PDF';imprimir.disabled=true;imprimir.addEventListener('click',()=>vista.print());
   const cerrar=doc.createElement('button');cerrar.type='button';cerrar.textContent='Cerrar vista previa';cerrar.addEventListener('click',()=>vista.close());
   barra.append(imprimir,cerrar);doc.body.replaceChildren(barra,copia);
   const imagenes=Array.from(copia.querySelectorAll('img'));void Promise.all(imagenes.map(img=>img.decode())).then(()=>{if(!vista.closed)imprimir.disabled=false;}).catch(()=>{if(!vista.closed){const aviso=doc.createElement('p');aviso.setAttribute('role','alert');aviso.textContent='No se pudieron cargar todas las imágenes. Cerrá y prepará nuevamente el documento.';barra.append(aviso);}});
   vista.focus();
  }catch{
   vista.close();setError('No se pudo preparar la vista previa del documento.');
  }finally{setEmitido(null);}
 }
 return <><button type="button" className="secondary-button boton-documento" disabled={disabled||!identidad} onClick={imprimir} title={etiqueta}><svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v7H6zM18 12h1"/></svg><span>{etiqueta}</span></button>
 {error&&<p role="alert">{error}</p>}
 {identidad&&emitido&&<section ref={contenido} hidden className="semilla-reporte-impreso" style={{fontFamily:formato?.diseno?.fuente??"Arial",color:"#17251f",["--documento-acento" as string]:formato?.color??"#286b48"}}><header>{formato?.mostrarLogo!==false&&identidad.logo&&<img src={identidad.logo} alt="Logo institucional"/>}<div><h1>{identidad.institucion}</h1>{formato?.mostrarLema!==false&&identidad.lema&&<small>{identidad.lema}</small>}<h2>{formato?.titulo??titulo}</h2></div></header><p className="documento-emision">Emitido por: {identidad.emisor} · {emitido}{version?' · Plantilla v'+version:''}</p>{children}{!!formato?.firmas.length&&<div className="documento-firmas">{formato.firmas.map((firma,i)=><span key={i}>{firma}</span>)}</div>}<footer>{formato?.pie&&<p>{formato.pie}</p>}SEMILLA · Documento generado desde el sistema.</footer></section>}</>;
}
