import {useEffect,useRef,useState,type ReactNode} from 'react';
import {flushSync} from 'react-dom';
import {useIdentidadDocumental} from '../../contextos/IdentidadDocumental';
import estilosDocumento from '../../estilos/componentes/documentos.css?inline';

export default function BotonDocumento({titulo,etiqueta,disabled,children}:{titulo:string;etiqueta:string;disabled?:boolean;children:ReactNode}){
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
   const estilo=doc.createElement('style');estilo.textContent=estilosDocumento;doc.head.append(estilo);
   const copia=doc.importNode(contenido.current,true);
   copia.removeAttribute('hidden');
   copia.querySelectorAll('img').forEach((img,i)=>{const original=contenido.current?.querySelectorAll('img')[i];if(original)img.src=original.src;});
   const barra=doc.createElement('nav');barra.className='documento-barra';
   const imprimir=doc.createElement('button');imprimir.type='button';imprimir.textContent='Imprimir / Guardar PDF';imprimir.addEventListener('click',()=>vista.print());
   const cerrar=doc.createElement('button');cerrar.type='button';cerrar.textContent='Cerrar vista previa';cerrar.addEventListener('click',()=>vista.close());
   barra.append(imprimir,cerrar);doc.body.replaceChildren(barra,copia);
   vista.focus();
  }catch{
   vista.close();setError('No se pudo preparar la vista previa del documento.');
  }finally{setEmitido(null);}
 }
 return <><button type="button" className="secondary-button" disabled={disabled||!identidad} onClick={imprimir}>{etiqueta}</button>
 {error&&<p role="alert">{error}</p>}
 {identidad&&emitido&&<section ref={contenido} hidden className="semilla-reporte-impreso"><header>{identidad.logo&&<img src={identidad.logo} alt="Logo institucional"/>}<div><h1>{identidad.institucion}</h1><h2>{titulo}</h2></div></header><p>Emitido por: {identidad.emisor} · {emitido}</p>{children}<footer>SEMILLA · Documento generado desde el sistema.</footer></section>}</>;
}
