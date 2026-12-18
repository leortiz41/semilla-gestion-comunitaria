import Boton from '../boton/Boton';
import {X} from 'lucide-react';
import './modalOperativo.css';
import {useEffect,useId,useRef,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
export default function ModalOperativo({titulo,children,onCerrar,ocupado=false}:{titulo:string;children:ReactNode;onCerrar:()=>void;ocupado?:boolean}){
 const ref=useRef<HTMLDialogElement>(null),id=useId();
 const cerrar=useRef(onCerrar),bloqueado=useRef(ocupado);
 cerrar.current=onCerrar;bloqueado.current=ocupado;
 useEffect(()=>{
  const dialog=ref.current;if(!dialog)return;
  const previo=document.activeElement instanceof HTMLElement?document.activeElement:null;
  const overflow=document.body.style.overflow;
  dialog.showModal();document.body.style.overflow='hidden';
  return()=>{dialog.close();document.body.style.overflow=overflow;if(previo?.isConnected)previo.focus({preventScroll:true});};
 },[]);
 return createPortal(<dialog ref={ref} className="pagos-dialogo" aria-labelledby={id} onCancel={e=>{e.preventDefault();if(!bloqueado.current)cerrar.current();}}>
 <header className="pagos-dialogo__cabecera"><h2 id={id}>{titulo}</h2><Boton tamano="icono" aria-label="Cerrar ventana" title="Cerrar ventana" disabled={ocupado} onClick={onCerrar} icono={<X size={19}/>}/></header>
 <div className="pagos-dialogo__contenido">{children}</div>
 </dialog>,document.body);
}
