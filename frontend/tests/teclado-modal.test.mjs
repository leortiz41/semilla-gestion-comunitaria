import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {registrarModal,hayModalActivo,solicitarCierreModal,confirmarDescarteModal,confirmarDescarteFormulario} from '../src/shared/componentes/modal-operativo/tecladoModal.ts';

// DOM mínimo para probar el coordinador sin añadir dependencias de navegador al pipeline.
const originales=new Map(['document','HTMLElement','HTMLInputElement','getComputedStyle','window'].map(k=>[k,globalThis[k]]));
const listeners=new Map();
const documento={
 activeElement:null,body:{style:{overflow:'auto'}},
 addEventListener(tipo,fn){if(!listeners.has(tipo))listeners.set(tipo,new Set());listeners.get(tipo).add(fn);},
 removeEventListener(tipo,fn){listeners.get(tipo)?.delete(fn);},
};
function emitir(tipo,evento){for(const fn of [...(listeners.get(tipo)||[])])fn(evento);}
class Elemento extends EventTarget{
 constructor(nombre,tabIndex=0){super();this.nombre=nombre;this.tabIndex=tabIndex;this.hijos=[];this.isConnected=true;this.visible=true;this.disabled=false;this.ocupado=false;this.open=false;}
 add(...hijos){this.hijos.push(...hijos);for(const hijo of hijos)hijo.padre=this;return this;}
 descendientes(){return this.hijos.flatMap(x=>[x,...x.descendientes()]);}
 contains(x){return x===this||this.descendientes().includes(x);}
 getClientRects(){return this.visible?[{}]:[];}
 closest(sel){return this.matches(sel)?this:(this.padre?.closest(sel)??null);}
 matches(sel){
  if(sel.startsWith(':disabled'))return this.disabled;
  if(sel==='form')return this.tipo==='form';
  if(sel.startsWith('input:not'))return ['input','select','textarea','editable'].includes(this.tipo);
  if(sel==='[data-modal-modifica]')return this.modifica===true;
  if(sel==='[data-modal-ignorar-cambios]')return this.ignorar===true;
  if(sel==='[data-modal-cambios]')return this.cambios!==undefined;
  if(sel==='[data-modal-cambios="true"]')return this.cambios===true;
  return false;
 }
 querySelectorAll(){return this.descendientes();}
 querySelector(sel){return this.descendientes().find(x=>sel==='[data-modal-foco]'?x.preferido:sel==='[data-modal-ocupado="true"]'?x.ocupado:x.matches(sel))??null;}
 focus(){documento.activeElement=this;emitir('focusin',{target:this});}
 showModal(){this.open=true;}
 close(){this.open=false;}
}
globalThis.document=documento;globalThis.HTMLElement=Elemento;globalThis.HTMLInputElement=class extends Elemento{};globalThis.getComputedStyle=()=>({visibility:'visible'});
after(()=>{for(const [k,v] of originales){if(v===undefined)delete globalThis[k];else globalThis[k]=v;}});
function tecla(key,{shiftKey=false,repeat=false,defaultPrevented=false,isComposing=false}={}){
 const e={key,shiftKey,repeat,defaultPrevented,isComposing,preventDefault(){this.defaultPrevented=true;}};
 emitir('keydown',e);return e;
}
test('Escape cierra solo el modal superior y restaura foco y scroll en orden',()=>{
 const activador=new Elemento('abrir');activador.focus();
 const boton=new Elemento('abrir foto'),galeria=new Elemento('galeria',-1).add(boton);
 let salirGaleria,salirFoto;
 salirGaleria=registrarModal(galeria,{ocupado:()=>false,cerrar:()=>salirGaleria()});
 const cerrar=new Elemento('cerrar foto'),foto=new Elemento('foto',-1).add(cerrar);
 salirFoto=registrarModal(foto,{ocupado:()=>false,cerrar:()=>salirFoto()});
 assert.equal(documento.activeElement,cerrar);assert.equal(documento.body.style.overflow,'hidden');
 solicitarCierreModal(galeria);assert.equal(documento.activeElement,cerrar);
 tecla('Escape');assert.equal(documento.activeElement,boton);assert.ok(hayModalActivo());
 tecla('Escape',{repeat:true});assert.ok(hayModalActivo());
 tecla('Escape');assert.equal(documento.activeElement,activador);assert.equal(documento.body.style.overflow,'auto');assert.equal(hayModalActivo(),false);
 assert.equal(listeners.get('keydown').size,0);
});
test('Tab y Shift+Tab envuelven el foco, omiten controles ocultos y deshabilitados y corrigen foco externo',()=>{
 const primero=new Elemento('primero'),ultimo=new Elemento('ultimo'),oculto=new Elemento('oculto'),disabled=new Elemento('deshabilitado');
 oculto.visible=false;disabled.disabled=true;
 const modal=new Elemento('modal',-1).add(primero,oculto,disabled,ultimo);const externo=new Elemento('externo');
 externo.focus();const salir=registrarModal(modal,{ocupado:()=>false,cerrar:()=>{}});
 assert.equal(documento.activeElement,primero);assert.ok(tecla('Tab',{shiftKey:true}).defaultPrevented);assert.equal(documento.activeElement,ultimo);
 assert.ok(tecla('Tab').defaultPrevented);assert.equal(documento.activeElement,primero);
 externo.focus();assert.equal(documento.activeElement,primero);
 primero.disabled=true;ultimo.disabled=true;tecla('Tab');assert.equal(documento.activeElement,modal);
 salir();assert.equal(documento.activeElement,externo);
});
test('Escape respeta eventos consumidos, composición de texto, guardado y ocupación de un hijo',()=>{
 const boton=new Elemento('cancelar'),hijo=new Elemento('hijo',-1),modal=new Elemento('modal',-1).add(boton,hijo);
 let ocupado=true,cierres=0;const salir=registrarModal(modal,{ocupado:()=>ocupado,cerrar:()=>{cierres++;}});
 tecla('Escape');assert.equal(cierres,0);ocupado=false;hijo.ocupado=true;solicitarCierreModal(modal);tecla('Escape');assert.equal(cierres,0);
 hijo.ocupado=false;tecla('Escape',{defaultPrevented:true});tecla('Escape',{isComposing:true});assert.equal(cierres,0);
 tecla('Escape');assert.equal(cierres,1);salir();
});
test('dialog nativo gestiona cancel sin doble cierre y conserva retorno explícito',()=>{
 let cierres=0,ocupado=true;const retorno=new Elemento('activador original'),dialogo=new Elemento('nativo',-1).add(new Elemento('cerrar'));
 const salir=registrarModal(dialogo,{nativo:true,ocupado:()=>ocupado,cerrar:()=>{cierres++;},retorno:()=>retorno});
 assert.equal(dialogo.open,true);assert.equal(tecla('Escape').defaultPrevented,false);
 const cancel=()=>dialogo.dispatchEvent(new Event('cancel',{cancelable:true}));
 assert.equal(cancel(),false);assert.equal(cierres,0);ocupado=false;assert.equal(cancel(),false);assert.equal(cierres,1);
 salir();assert.equal(dialogo.open,false);assert.equal(documento.activeElement,retorno);
});

// Evento de edición delegado: conserva el target real sin construir un navegador completo.
function editar(modal,control,tipo='input'){
 const evento=new Event(tipo,{bubbles:true});
 Object.defineProperty(evento,'target',{value:control});
 modal.dispatchEvent(evento);
}
test('Escape, botón y fondo: conservan cambios si se cancela y solo descartan con confirmación',()=>{
 const campo=new Elemento('nombre');campo.tipo='input';
 const form=new Elemento('form');form.tipo='form';form.add(campo);
 const modal=new Elemento('familia',-1).add(form);
 let cierres=0,preguntas=0,aceptar=false;
 globalThis.window={confirm(m){preguntas++;assert.match(m,/cambios sin guardar/);return aceptar;}};
 const salir=registrarModal(modal,{ocupado:()=>false,cerrar:()=>{cierres++;}});
 editar(modal,campo);tecla('Escape');assert.equal(cierres,0);assert.equal(preguntas,1);
 solicitarCierreModal(modal);assert.equal(cierres,0);assert.equal(preguntas,2);
 tecla('Escape',{repeat:true});assert.equal(preguntas,2);
 aceptar=true;solicitarCierreModal(modal);assert.equal(cierres,1);assert.equal(preguntas,3);
 salir();
});
test('dialog nativo: cancel respeta las ediciones y el guardado en curso',()=>{
 const campo=new Elemento('proyecto');campo.tipo='select';
 const modal=new Elemento('nativo',-1).add(campo);
 let ocupado=false,cierres=0,preguntas=0,aceptar=false;
 globalThis.window={confirm(){preguntas++;return aceptar;}};
 const salir=registrarModal(modal,{nativo:true,ocupado:()=>ocupado,cerrar:()=>{cierres++;}});
 editar(modal,campo,'change');const cancel=()=>modal.dispatchEvent(new Event('cancel',{cancelable:true}));
 ocupado=true;cancel();assert.equal(preguntas,0);
 ocupado=false;cancel();assert.equal(preguntas,1);assert.equal(cierres,0);
 aceptar=true;cancel();assert.equal(cierres,1);salir();
});
test('No pregunta por modal limpio, búsqueda, ni formularios desmontados tras guardar',()=>{
 const campo=new Elemento('nombre');campo.tipo='input';
 const form=new Elemento('form');form.tipo='form';form.add(campo);
 const buscar=new Elemento('buscar');buscar.tipo='input';buscar.ignorar=true;
 const modal=new Elemento('familia',-1).add(form,buscar);
 let cierres=0,preguntas=0;
 globalThis.window={confirm(){preguntas++;return false;}};
 const salir=registrarModal(modal,{ocupado:()=>false,cerrar:()=>{cierres++;}});
 editar(modal,buscar);tecla('Escape');assert.equal(cierres,1);assert.equal(preguntas,0);
 editar(modal,campo);modal.hijos=[buscar];tecla('Escape');assert.equal(cierres,2);assert.equal(preguntas,0);
 salir();
});
test('Protege la carga seleccionada hasta el éxito y confirma cambio de sección sin borrar otros formularios',()=>{
 const archivo=new Elemento('archivo');archivo.tipo='input';
 const carga=new Elemento('carga');carga.tipo='form';carga.cambios=false;carga.add(archivo);
 const campo=new Elemento('integrante');campo.tipo='input';
 const form=new Elemento('form');form.tipo='form';form.add(campo);
 const modal=new Elemento('expediente',-1).add(carga,form);
 let aceptar=false,preguntas=0;
 globalThis.window={confirm(){preguntas++;return aceptar;}};
 const salir=registrarModal(modal,{ocupado:()=>false,cerrar:()=>{}});
 editar(modal,archivo,'change');carga.cambios=true;
 assert.equal(confirmarDescarteModal(modal),false);
 carga.cambios=false;assert.equal(confirmarDescarteModal(modal),true);assert.equal(preguntas,1);
 editar(modal,campo);assert.equal(confirmarDescarteFormulario(form),false);
 assert.equal(confirmarDescarteModal(modal),false);aceptar=true;
 assert.equal(confirmarDescarteFormulario(form),true);assert.equal(confirmarDescarteModal(modal),true);
 assert.equal(preguntas,4);salir();
});
test('Los cambios de un modal inferior sobreviven a cerrar el superior; agregar o retirar filas cuenta como edición',()=>{
 const boton=new Elemento('quitar fila');boton.modifica=true;
 const form=new Elemento('form');form.tipo='form';form.add(boton);
 const inferior=new Elemento('brigada',-1).add(form),superior=new Elemento('foto',-1);
 let preguntas=0,cierres=0,salirSuperior;
 globalThis.window={confirm(){preguntas++;return false;}};
 const salir=registrarModal(inferior,{ocupado:()=>false,cerrar:()=>{cierres++;}});
 editar(inferior,boton,'click');
 salirSuperior=registrarModal(superior,{ocupado:()=>false,cerrar:()=>salirSuperior()});
 tecla('Escape');assert.equal(preguntas,0);
 tecla('Escape');assert.equal(preguntas,1);assert.equal(cierres,0);salir();
});
