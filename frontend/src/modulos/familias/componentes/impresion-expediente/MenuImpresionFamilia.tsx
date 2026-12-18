import {useEffect,useId,useRef,useState,type KeyboardEvent} from 'react';
import {ChevronDown,Printer} from 'lucide-react';
import Boton from '../../../../shared/componentes/boton/Boton';
import type {DatosGenerales} from '../../EvaluacionFamilia';
import ImprimirFichaFamilia from './ImprimirFichaFamilia';
import ImprimirExpedienteFamilia from './ImprimirExpedienteFamilia';
import './menuImpresionFamilia.css';

export default function MenuImpresionFamilia(props:{token:string;familiaId:string;nombreFamilia:string;datosGenerales:DatosGenerales}){
 const [abierto,setAbierto]=useState(false);
 const raiz=useRef<HTMLDivElement>(null),panel=useRef<HTMLDivElement>(null);
 const id=useId();
 function cerrar(devolverFoco=false){
  if(devolverFoco)raiz.current?.querySelector<HTMLButtonElement>('.familias-menu-impresion__activador')?.focus({preventScroll:true});
  setAbierto(false);
 }
 useEffect(()=>{
  if(!abierto)return;
  function fuera(e:PointerEvent){if(!raiz.current?.contains(e.target as Node))setAbierto(false);}
  document.addEventListener('pointerdown',fuera);
  return()=>document.removeEventListener('pointerdown',fuera);
 },[abierto]);
 function teclado(e:KeyboardEvent<HTMLDivElement>){
  if(e.key==='Escape'&&abierto){e.preventDefault();e.stopPropagation();cerrar(true);return;}
  if(!abierto||e.altKey||e.ctrlKey||e.metaKey||e.nativeEvent.isComposing||!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
  const botones=Array.from(panel.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')??[]);
  if(!botones.length)return;
  e.preventDefault();
  const actual=botones.indexOf(document.activeElement as HTMLButtonElement);
  const posicion=e.key==='Home'?0:e.key==='End'?botones.length-1:e.key==='ArrowDown'?(actual+1)%botones.length:(actual<=0?botones.length-1:actual-1);
  botones[posicion].focus();
 }
 return <div ref={raiz} className="familias-menu-impresion" onKeyDown={teclado} onBlur={e=>{if(e.relatedTarget&&!raiz.current?.contains(e.relatedTarget))cerrar();}}>
  <Boton variante="documental" className="familias-menu-impresion__activador" aria-expanded={abierto} aria-controls={id} onClick={e=>{e.currentTarget.focus({preventScroll:true});setAbierto(v=>!v);}}
    icono={<Printer size={17} aria-hidden="true"/>}>Imprimir <ChevronDown size={15} aria-hidden="true"/></Boton>
  {/* Ocultar sin desmontar: las vistas de impresión y su preparación pertenecen a estos componentes. */}
  <div ref={panel} id={id} role="group" aria-label="Opciones de impresión" className="familias-menu-impresion__panel" hidden={!abierto}>
   <ImprimirFichaFamilia {...props} alPrepararVista={()=>cerrar(Boolean(raiz.current?.contains(document.activeElement)))}/>
   <ImprimirExpedienteFamilia {...props} alPrepararVista={()=>cerrar(Boolean(raiz.current?.contains(document.activeElement)))}/>
  </div>
 </div>;
}
