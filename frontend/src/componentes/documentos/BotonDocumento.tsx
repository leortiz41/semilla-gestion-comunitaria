import {useEffect,useState,type ReactNode} from 'react';
import {createPortal,flushSync} from 'react-dom';
import {useIdentidadDocumental} from '../../contextos/IdentidadDocumental';
import '../../estilos/componentes/documentos.css';
export default function BotonDocumento({titulo,etiqueta,disabled,children}:{titulo:string;etiqueta:string;disabled?:boolean;children:ReactNode}){
 const identidad=useIdentidadDocumental();
 const [emitido,setEmitido]=useState<string|null>(null);
 useEffect(()=>{const cerrar=()=>setEmitido(null);window.addEventListener('afterprint',cerrar);return()=>window.removeEventListener('afterprint',cerrar);},[]);
 function imprimir(){if(!identidad||document.querySelector('.semilla-reporte-impreso'))return;
  flushSync(()=>setEmitido(new Date().toLocaleString('es-HN')));
  window.print();
 }
 return <><button type="button" className="secondary-button" disabled={disabled||!identidad||!!emitido} onClick={imprimir}>{etiqueta}</button>
 {identidad&&emitido&&createPortal(<section className="semilla-reporte-impreso"><header>{identidad.logo&&<img src={identidad.logo} alt="Logo institucional"/>}<div><h1>{identidad.institucion}</h1><h2>{titulo}</h2></div></header><p>Emitido por: {identidad.emisor} · {emitido}</p>{children}<footer>SEMILLA · Documento generado desde el sistema.</footer></section>,document.body)}</>;
}
