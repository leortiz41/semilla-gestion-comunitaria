// Coordinación única para ventanas nativas y personalizadas. No depende de módulos de negocio.
type Opciones={cerrar:()=>void;ocupado:()=>boolean;nativo?:boolean;retorno?:()=>HTMLElement|null};
type Modal={elemento:HTMLElement;opciones:Opciones;previo:HTMLElement|null;ediciones:Set<HTMLElement>};
const abiertos:Modal[]=[];
let overflowAnterior='';
let corrigiendoFoco=false;
const superior=()=>abiertos.at(-1);
export const hayModalActivo=()=>Boolean(superior());
const selector='a[href],area[href],button,input,select,textarea,iframe,summary,[contenteditable]:not([contenteditable="false"]),[tabindex]';
function visible(e:HTMLElement){
 return e.isConnected&&!e.closest('[hidden],[inert]')&&e.getClientRects().length>0&&getComputedStyle(e).visibility==='visible';
}
function enfocable(e:HTMLElement){
 return visible(e)&&!e.matches(':disabled,input[type="hidden"]')&&e.tabIndex>=0;
}
function controles(e:HTMLElement){
 const lista=Array.from(e.querySelectorAll<HTMLElement>(selector)).filter(enfocable);
 // Un grupo de radios participa una sola vez en la secuencia natural de Tab.
 const radios=lista.filter((x):x is HTMLInputElement=>x instanceof HTMLInputElement&&x.type==='radio'&&!!x.name);
 return lista.filter(x=>{
  if(!(x instanceof HTMLInputElement)||x.type!=='radio'||!x.name)return true;
  const grupo=radios.filter(r=>r.name===x.name&&r.form===x.form);
  return (grupo.find(r=>r.checked)??grupo[0])===x;
 }).sort((a,b)=>(a.tabIndex||Number.MAX_SAFE_INTEGER)-(b.tabIndex||Number.MAX_SAFE_INTEGER));
}
function enfocarModal(m:Modal){
 const marcado=m.elemento.querySelector<HTMLElement>('[data-modal-foco]');
 const destino=marcado&&enfocable(marcado)?marcado:controles(m.elemento)[0];
 // El contenedor personalizado lleva tabindex=-1; dialog nativo puede enfocarse por el navegador.
 (destino??m.elemento).focus({preventScroll:true});
}
export function modalOcupado(elemento:HTMLElement|null){
 const m=abiertos.find(x=>x.elemento===elemento);
 return Boolean(m&&(m.opciones.ocupado()||m.elemento.querySelector('[data-modal-ocupado="true"]')));
}
// Solo se conservan referencias a controles/formularios modificados, nunca sus valores.
const mensajeDescarte='Hay cambios sin guardar. ¿Descartar los cambios y continuar?';
function registrarEdicion(m:Modal,evento:Event){
 if(superior()!==m||!(evento.target instanceof HTMLElement))return;
 const objetivo=evento.target;
 if(!m.elemento.contains(objetivo)||objetivo.closest('[data-modal-ignorar-cambios]'))return;
 const control=evento.type==='click'
  ?objetivo.closest<HTMLElement>('[data-modal-modifica]')
  :objetivo.closest<HTMLElement>('input:not([type="hidden"]):not([type="search"]):not([type="button"]):not([type="submit"]),select,textarea,[contenteditable="true"]');
 if(!control||control.matches(':disabled,[readonly]'))return;
 // Un formulario con estado explícito (p. ej. carga de archivos) controla su propia limpieza.
 if(control.closest('[data-modal-cambios]'))return;
 const alcance=control.closest<HTMLElement>('form')??control;
 if(m.elemento.contains(alcance))m.ediciones.add(alcance);
}
function tieneCambios(m:Modal,alcance:HTMLElement){
 for(const editado of m.ediciones){
  if(!m.elemento.contains(editado)){m.ediciones.delete(editado);continue;}
  if(alcance.contains(editado))return true;
 }
 return alcance.matches('[data-modal-cambios="true"]')||Boolean(alcance.querySelector('[data-modal-cambios="true"]'));
}
/** Para acciones internas que desmontan un formulario o cambian de sección. */
export function confirmarDescarteModal(elemento:HTMLElement|null,alcance:HTMLElement|null=elemento){
 const m=superior();
 if(!m||m.elemento!==elemento||!alcance||!m.elemento.contains(alcance)||modalOcupado(elemento))return false;
 if(tieneCambios(m,alcance)&&!window.confirm(mensajeDescarte))return false;
 // Solo limpiar tras una decisión afirmativa; los formularios fallidos siguen protegidos.
 for(const editado of m.ediciones)if(alcance.contains(editado))m.ediciones.delete(editado);
 return true;
}
export function confirmarDescarteFormulario(formulario:HTMLElement|null){
 const m=superior();
 return Boolean(m&&confirmarDescarteModal(m.elemento,formulario));
}
export function solicitarCierreModal(elemento:HTMLElement|null){
 const m=superior();
 if(m&&confirmarDescarteModal(elemento))m.opciones.cerrar();
}
function teclado(e:KeyboardEvent){
 const m=superior();if(!m||e.defaultPrevented||e.isComposing)return;
 if(e.key==='Escape'){
  // Nativo: dejar que el navegador resuelva primero select/controles y emita cancel.
  if(m.opciones.nativo&&!e.repeat)return;
  e.preventDefault();
  if(!e.repeat)solicitarCierreModal(m.elemento);
  return;
 }
 if(e.key!=='Tab'||e.altKey||e.ctrlKey||e.metaKey)return;
 const lista=controles(m.elemento),activo=document.activeElement;
 const indice=lista.indexOf(activo as HTMLElement);
 // Evitar salida al fondo, incluso si todos los controles están deshabilitados.
 if(!lista.length||indice<0||(e.shiftKey?indice===0:indice===lista.length-1)){
  e.preventDefault();
  (lista[e.shiftKey?lista.length-1:0]??m.elemento).focus({preventScroll:true});
 }
}
function foco(e:FocusEvent){
 const m=superior();
 if(!m||corrigiendoFoco||m.elemento.contains(e.target as Node))return;
 corrigiendoFoco=true;
 try{enfocarModal(m);}finally{corrigiendoFoco=false;}
}
export function registrarModal(elemento:HTMLElement,opciones:Opciones){
 const m:Modal={elemento,opciones,previo:opciones.retorno?.()??(document.activeElement instanceof HTMLElement?document.activeElement:null),ediciones:new Set()};
 if(!abiertos.length){
  overflowAnterior=document.body.style.overflow;
  document.body.style.overflow='hidden';
  document.addEventListener('keydown',teclado);
  document.addEventListener('focusin',foco);
 }
 abiertos.push(m);
 const editar=(e:Event)=>registrarEdicion(m,e);
 for(const tipo of ['input','change','click'])elemento.addEventListener(tipo,editar,true);
 const dialogo=opciones.nativo?elemento as HTMLDialogElement:null;
 const cancelar=(e:Event)=>{e.preventDefault();solicitarCierreModal(elemento);};
 if(dialogo){dialogo.addEventListener('cancel',cancelar);if(!dialogo.open)dialogo.showModal();}
 enfocarModal(m);
 return ()=>{
  const indice=abiertos.indexOf(m);if(indice<0)return;
  const eraSuperior=superior()===m;
  abiertos.splice(indice,1);
  for(const tipo of ['input','change','click'])elemento.removeEventListener(tipo,editar,true);
  m.ediciones.clear();
  // Si una ventana inferior se desmonta, conservar el activador original para la superior.
  for(const otra of abiertos){if(otra.previo&&elemento.contains(otra.previo))otra.previo=m.previo;}
  if(dialogo){dialogo.removeEventListener('cancel',cancelar);if(dialogo.open)dialogo.close();}
  if(!abiertos.length){
   document.removeEventListener('keydown',teclado);
   document.removeEventListener('focusin',foco);
   document.body.style.overflow=overflowAnterior;
  }
  if(eraSuperior){
   const siguiente=superior();
   if(m.previo&&visible(m.previo)&&!m.previo.matches(':disabled')&&(!siguiente||siguiente.elemento.contains(m.previo)))m.previo.focus({preventScroll:true});
   else if(siguiente)enfocarModal(siguiente);
  }
 };
}
