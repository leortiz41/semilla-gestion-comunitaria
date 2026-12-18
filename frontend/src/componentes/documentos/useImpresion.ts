import {useEffect,useRef,useState} from 'react';
import {flushSync} from 'react-dom';
import {capturarVista,mostrarVista,type Captura} from './vistaImpresion';
import {paginaImpresion} from './paginaImpresion';
import estilosDocumento from '../../estilos/componentes/documentos';
import {useIdentidadDocumental} from '../../contextos/IdentidadDocumental';
import type {Formato} from './tiposPlantilla';

export function useImpresion(titulo:string, formato?:Formato, onVista?:(captura:Captura)=>void, preparar?:()=>Promise<void>) {
 const identidad=useIdentidadDocumental();
 const [emitido,setEmitido]=useState<string|null>(null);
 const [error,setError]=useState('');
 const [preparando,setPreparando]=useState(false);
 const contenido=useRef<HTMLElement|null>(null);
 const ventana=useRef<Window|null>(null);
 useEffect(()=>()=>{ventana.current?.close();},[]);
 async function imprimir(){
  if(!identidad||preparando)return;
  setError('');
  ventana.current?.close();
  const vista=window.open('','_blank');
  if(!vista){setError('El navegador bloqueó la vista previa. Permití las ventanas emergentes de SEMILLA e intentá nuevamente.');return;}
  ventana.current=vista;
  try{
   vista.opener=null;
   if(preparar){setPreparando(true);vista.document.body.textContent="Preparando documento…";await preparar();if(vista.closed)return;}
   flushSync(()=>setEmitido(new Date().toLocaleString('es-HN')));
   if(!contenido.current)throw new Error('Documento no disponible');
   const css=estilosDocumento+paginaImpresion(identidad,formato?.diseno);
   const documento={titulo,css,contenido:contenido.current};
   const lista=mostrarVista(vista,documento);
   if(onVista)void Promise.all([lista,capturarVista(documento)]).then(([ok,captura])=>{
     if(ok)onVista(captura);
   }).catch(()=>setError('No se pudo conservar esta vista en el historial.'));
   return true;
  }catch{
   vista.close();setError('No se pudo preparar la vista previa del documento.');
  }finally{setEmitido(null);setPreparando(false);}
 }
 return {identidad, contenido, emitido, error, imprimir, preparando};
}
