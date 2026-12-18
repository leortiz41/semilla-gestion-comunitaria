import './tecladoModal.css';
import './confirmacion-descarte/confirmacionDescarte.css';
import '../boton/boton.css';
import {useLayoutEffect,useRef} from 'react';
import {registrarModal,solicitarCierreModal,modalOcupado,confirmarDescarteModal} from './tecladoModal';

export function useModalTeclado<T extends HTMLElement=HTMLElement>({abierto=true,ocupado=false,onCerrar,nativo=false,retorno}:{abierto?:boolean;ocupado?:boolean;onCerrar:()=>void;nativo?:boolean;retorno?:()=>HTMLElement|null}){
 const ref=useRef<T>(null);
 const actual=useRef({ocupado,onCerrar,retorno});actual.current={ocupado,onCerrar,retorno};
 useLayoutEffect(()=>{
  if(!abierto||!ref.current)return;
  return registrarModal(ref.current,{nativo,ocupado:()=>actual.current.ocupado,cerrar:()=>actual.current.onCerrar(),retorno:()=>actual.current.retorno?.()??null});
 },[abierto,nativo]);
 return {ref,cerrar:()=>solicitarCierreModal(ref.current),estaOcupado:()=>modalOcupado(ref.current),confirmarDescarte:(continuar:()=>void)=>confirmarDescarteModal(ref.current,continuar)};
}
