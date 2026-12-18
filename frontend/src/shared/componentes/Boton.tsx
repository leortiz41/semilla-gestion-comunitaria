import type {ButtonHTMLAttributes,ReactNode} from 'react';
import {LoaderCircle} from 'lucide-react';
import './boton.css';
export type VarianteBoton='primario'|'secundario'|'informativo'|'advertencia'|'destructivo'|'documental';
type Props=ButtonHTMLAttributes<HTMLButtonElement>&{variante?:VarianteBoton;tamano?:'normal'|'icono';ocupado?:boolean;icono?:ReactNode};
export default function Boton({variante='secundario',tamano='normal',ocupado=false,icono,children,disabled,type='button',className='',...props}:Props){
 return <button {...props} type={type} className={`semilla-boton ${className}`.trim()} data-variante={variante} data-tamano={tamano} disabled={disabled||ocupado} aria-busy={ocupado||undefined}>
 {ocupado?<LoaderCircle size={17} aria-hidden="true"/>:icono&&<span aria-hidden="true">{icono}</span>}{children}
 </button>;
}
