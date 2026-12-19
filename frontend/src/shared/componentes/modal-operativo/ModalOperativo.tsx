import Boton from '../boton/Boton';
import {X} from 'lucide-react';
import './modalOperativo.css';
import {useId,type ReactNode} from 'react';
import {useModalTeclado} from './useModalTeclado';
import {createPortal} from 'react-dom';
export default function ModalOperativo({titulo,children,onCerrar,ocupado=false}:{titulo:string;children:ReactNode;onCerrar:()=>void;ocupado?:boolean}){
 const id=useId(),{ref,cerrar}=useModalTeclado<HTMLDialogElement>({onCerrar,ocupado,nativo:true});
 return createPortal(<dialog ref={ref} className="pagos-dialogo" aria-labelledby={id}>
 <header className="pagos-dialogo__cabecera"><h2 id={id}>{titulo}</h2><Boton tamano="icono" aria-label="Cerrar ventana" title="Cerrar ventana (Esc)" aria-keyshortcuts="Escape" disabled={ocupado} onClick={cerrar} icono={<X size={19}/>}/></header>
 <div className="pagos-dialogo__contenido">{children}</div>
 </dialog>,document.body);
}
