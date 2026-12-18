import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {registrarModal,hayModalActivo,solicitarCierreModal} from '../src/shared/componentes/modal-operativo/tecladoModal.ts';

// DOM mínimo para probar el coordinador sin añadir dependencias de navegador al pipeline.
const originales=new Map(['document','HTMLElement','HTMLInputElement','getComputedStyle'].map(k=>[k,globalThis[k]]));
const listeners=new Map();
const documento={
 activeElement:null,body:{style:{overflow:'auto'}},
 addEventListener(tipo,fn){if(!listeners.has(tipo))listeners.set(tipo,new Set());listeners.get(tipo).add(fn);},
 removeEventListener(tipo,fn){listeners.get(tipo)?.delete(fn);},
};
function emitir(tipo,evento){for(const fn of [...(listeners.get(tipo)||[])])fn(evento);}
class Elemento extends EventTarget{
 constructor(nombre,tabIndex=0){super();this.nombre=nombre;this.tabIndex=tabIndex;this.hijos=[];this.isConnected=true;this.visible=true;this.disabled=false;this.ocupado=false;this.open=false;}
 add(...hijos){this.hijos.push(...hijos);return this;}
 descendientes(){return this.hijos.flatMap(x=>[x,...x.descendientes()]);}
 contains(x){return x===this||this.descendientes().includes(x);}
 getClientRects(){return this.visible?[{}]:[];}
 closest(){return null;}
 matches(){return this.disabled;}
 querySelectorAll(){return this.descendientes();}
 querySelector(sel){return this.descendientes().find(x=>sel==='[data-modal-foco]'?x.preferido:x.ocupado)??null;}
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
