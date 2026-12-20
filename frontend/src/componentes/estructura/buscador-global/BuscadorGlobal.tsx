import { fetchConSesion } from '../../../infraestructura/autenticacion/clienteSesion';
import {useEffect,useId,useState,type KeyboardEvent} from 'react';
import {createPortal} from 'react-dom';
import {ArrowRight,Search,X} from 'lucide-react';
import Boton from '../../../shared/componentes/boton/Boton';
import {useModalTeclado} from '../../../shared/componentes/modal-operativo/useModalTeclado';
import {hayModalActivo} from '../../../shared/componentes/modal-operativo/tecladoModal';
import type {SeccionBarraLateral} from '../../../tipos/navegacion';
import {consultaRegistrosValida,etiquetasRegistro,filtrarModulos,siguienteIndice,type OpcionBusqueda,type RegistroBusqueda} from './busquedaGlobal';
import './buscadorGlobal.css';

const API=import.meta.env.VITE_API_URL||'http://localhost:3000/api';
export default function BuscadorGlobal({token,modulos,buscarRegistros,onElegir}:{token:string;modulos:{clave:SeccionBarraLateral;etiqueta:string}[];buscarRegistros:boolean;onElegir:(opcion:OpcionBusqueda)=>void}){
 const [abierto,setAbierto]=useState(false),[q,setQ]=useState(''),[indice,setIndice]=useState(0);
 const [respuesta,setRespuesta]=useState<{q:string;token:string;registros:RegistroBusqueda[];error:string}|null>(null);
 const {ref,cerrar}=useModalTeclado<HTMLDivElement>({abierto,onCerrar:()=>setAbierto(false)});
 const id=useId(),consulta=q.trim(),valida=consultaRegistrosValida(consulta);
 const actual=respuesta?.q===consulta&&respuesta.token===token?respuesta:null;
 const registros=buscarRegistros&&valida?(actual?.registros??[]).filter(r=>modulos.some(m=>m.clave===r.tipo)):[];
 const opciones=[...filtrarModulos(modulos,q),...registros];
 const seleccionado=Math.min(indice,Math.max(0,opciones.length-1));
 const cargando=abierto&&buscarRegistros&&valida&&!actual;
 const mac=/Mac|iPhone|iPad/i.test(navigator.platform);
 function abrir(){setQ('');setIndice(0);setRespuesta(null);setAbierto(true);}
 useEffect(()=>{
  function tecla(e:globalThis.KeyboardEvent){
   if(e.defaultPrevented||e.isComposing||e.repeat||e.altKey||e.shiftKey||!(e.ctrlKey||e.metaKey)||e.key.toLowerCase()!=='k')return;
   if(hayModalActivo())return; // No cerrar ni superponer formularios activos.
   e.preventDefault();abrir();
  }
  document.addEventListener('keydown',tecla);return()=>document.removeEventListener('keydown',tecla);
 },[]);
 useEffect(()=>{
  if(!abierto||!buscarRegistros||!valida)return;
  const control=new AbortController();
  const espera=setTimeout(async()=>{
   try{
    const r=await fetchConSesion(API+'/busqueda?'+new URLSearchParams({q:consulta}),{headers:{Authorization:'Bearer '+token},signal:control.signal,cache:'no-store'});
    if(!r.ok)throw Error('No se pudieron consultar los registros.');
    const datos=await r.json() as {resultados:RegistroBusqueda[]};
    if(!control.signal.aborted)setRespuesta({q:consulta,token,registros:datos.resultados,error:''});
   }catch{if(!control.signal.aborted)setRespuesta({q:consulta,token,registros:[],error:'No se pudieron consultar los registros. Intentá nuevamente.'});}
  },300);
  return()=>{clearTimeout(espera);control.abort();};
 },[abierto,buscarRegistros,consulta,token,valida]);
 useEffect(()=>{if(abierto)document.getElementById(id+'-'+seleccionado)?.scrollIntoView({block:'nearest'});},[abierto,id,seleccionado]);
 function elegir(opcion:OpcionBusqueda){cerrar();onElegir(opcion);}
 function teclado(e:KeyboardEvent<HTMLInputElement>){
  if(e.nativeEvent.isComposing||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();setIndice(siguienteIndice(seleccionado,e.key==='ArrowDown'?1:-1,opciones.length));}
  if(e.key==='Enter'&&opciones[seleccionado]){e.preventDefault();elegir(opciones[seleccionado]);}
 }
 return <div className="buscador-global">
  <Boton className="buscador-global__activador" aria-label="Buscar en SEMILLA" aria-keyshortcuts="Control+K Meta+K" onClick={e=>{if(!hayModalActivo()){e.currentTarget.focus();abrir();}}} icono={<Search size={18}/>}>
   <span>Buscar</span><kbd>{mac?'⌘':'Ctrl'} K</kbd>
  </Boton>
  {abierto&&createPortal(<div className="buscador-global__fondo" onMouseDown={e=>{if(e.currentTarget===e.target)cerrar();}}>
   <div className="buscador-global__dialogo" ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Búsqueda global">
    <div className="buscador-global__entrada"><Search size={21} aria-hidden="true"/><input data-modal-foco data-modal-ignorar-cambios role="combobox" aria-label="Buscar módulos y registros" aria-autocomplete="list" aria-expanded="true" aria-controls={id} aria-activedescendant={opciones.length?id+'-'+seleccionado:undefined} value={q} maxLength={80} onChange={e=>{setQ(e.target.value);setIndice(0);setRespuesta(null);}} onKeyDown={teclado} placeholder={buscarRegistros?'Buscar módulos, familias, proyectos…':'Buscar módulos…'}/><Boton tamano="icono" aria-label="Cerrar búsqueda" onClick={cerrar} icono={<X size={18}/>}/></div>
    <div className="buscador-global__resultados" id={id} role="listbox" aria-label="Resultados">
     {opciones.map((o,i)=><div key={o.tipo==='modulo'?'modulo:'+o.seccion:o.tipo+':'+o.id} id={id+'-'+i} role="option" aria-selected={i===seleccionado} className="buscador-global__resultado" onMouseDown={e=>e.preventDefault()} onClick={()=>elegir(o)}>
      <div><strong>{o.titulo}</strong><small>{o.tipo==='modulo'?'Módulo':[etiquetasRegistro[o.tipo],o.codigo,o.detalle].filter(Boolean).join(' · ')}</small></div><ArrowRight size={17} aria-hidden="true"/>
     </div>)}
    </div>
    {cargando&&<p className="buscador-global__estado" role="status">Buscando registros…</p>}
    {actual?.error&&<p className="buscador-global__estado" role="alert">{actual.error}</p>}
    {!opciones.length&&!cargando&&!actual?.error&&<p className="buscador-global__estado" role="status">{buscarRegistros&&!valida?'Escribí al menos dos caracteres para buscar registros.':'No se encontraron resultados.'}</p>}
    <footer className="buscador-global__ayuda"><span><kbd>↑</kbd> <kbd>↓</kbd> Navegar</span><span><kbd>Enter</kbd> Abrir</span><span><kbd>Esc</kbd> Cerrar</span></footer>
   </div>
  </div>,document.body)}
 </div>;
}
