import {useState} from 'react';
import type {Bloque,Diseno,Formato} from './plantillasApi';
const nuevo=(tipo:Bloque['tipo'],valor:string):Bloque=>({tipo,valor,ancho:2,alineacion:'left',tamano:11,negrita:false});
export default function EstudioBloques({formato,catalogo,etiqueta,onChange}:{formato:Formato;catalogo:{obligatorios:string[];opcionales:string[]};etiqueta:(s:string)=>string;onChange:(v:Formato)=>void}){
 const [seleccion,setSeleccion]=useState(0);
 const d:Diseno=formato.diseno??{esquema:1,fuente:'Arial',papel:'A4',orientacion:'portrait',margen:15,bloques:formato.campos.map(c=>nuevo('campo',c))};
 const i=Math.min(seleccion,d.bloques.length-1),b=d.bloques[i];
 function aplicar(v:Diseno){onChange({...formato,diseno:v,campos:v.bloques.filter(x=>x.tipo==='campo').map(x=>x.valor)});}
 function bloques(a:Bloque[]){aplicar({...d,bloques:a});}
 function agregar(t:Bloque['tipo'],v:string){if(d.bloques.length>=40)return;bloques([...d.bloques,nuevo(t,v)]);setSeleccion(d.bloques.length);}
 function editar(v:Partial<Bloque>){bloques(d.bloques.map((x,j)=>j===i?{...x,...v}:x));}
 function mover(paso:number){const j=i+paso;if(j<0||j>=d.bloques.length)return;const a=[...d.bloques];[a[i],a[j]]=[a[j],a[i]];bloques(a);setSeleccion(j);}
 return <div className="estudio-bloques"><h3>Formato de página</h3><div className="estudio-propiedades">
 <label>Fuente<select value={d.fuente} onChange={e=>aplicar({...d,fuente:e.target.value as Diseno['fuente']})}>{['Arial','Georgia','Verdana'].map(x=><option key={x}>{x}</option>)}</select></label>
 <label>Papel<select value={d.papel} onChange={e=>aplicar({...d,papel:e.target.value as Diseno['papel']})}><option value="A4">A4</option><option value="LETTER">Carta</option><option value="LEGAL">Legal</option></select></label>
 <label>Orientación<select value={d.orientacion} onChange={e=>aplicar({...d,orientacion:e.target.value as Diseno['orientacion']})}><option value="portrait">Vertical</option><option value="landscape">Horizontal</option></select></label>
 <label>Margen: {d.margen} mm<input type="range" min={8} max={35} value={d.margen} onChange={e=>aplicar({...d,margen:Number(e.target.value)})}/></label></div>
 <h3>Elementos del documento</h3><div className="estudio-elementos"><button type="button" disabled={d.bloques.length>=40} onClick={()=>agregar('texto','Texto institucional')}>+ Texto</button><button type="button" disabled={d.bloques.length>=40} onClick={()=>agregar('separador','')}>+ Separador</button>{catalogo.opcionales.filter(c=>!formato.campos.includes(c)).map(c=><button key={c} type="button" disabled={d.bloques.length>=40} onClick={()=>agregar('campo',c)}>+ {etiqueta(c)}</button>)}</div>
 <div className="estudio-lista">{d.bloques.map((x,j)=><button type="button" key={j} aria-pressed={j===i} onClick={()=>setSeleccion(j)}>{x.tipo==='campo'?etiqueta(x.valor):x.tipo==='texto'?'Texto: '+x.valor:'Separador'}{x.tipo==='campo'&&catalogo.obligatorios.includes(x.valor)?' · Obligatorio':''}</button>)}</div>
 {b&&<div className="estudio-inspector"><h3>Propiedades del elemento</h3><div className="estudio-elementos"><button type="button" disabled={i===0} onClick={()=>mover(-1)}>↑ Subir</button><button type="button" disabled={i===d.bloques.length-1} onClick={()=>mover(1)}>↓ Bajar</button><button type="button" disabled={b.tipo==='campo'&&catalogo.obligatorios.includes(b.valor)} onClick={()=>bloques(d.bloques.filter((_,j)=>j!==i))}>Quitar</button></div>
 {b.tipo==='texto'&&<label>Contenido<input maxLength={200} value={b.valor} onChange={e=>editar({valor:e.target.value})}/></label>}
 <div className="estudio-propiedades"><label>Ancho<select value={b.ancho} onChange={e=>editar({ancho:Number(e.target.value) as 1|2})}><option value={2}>Completo</option><option value={1}>Media columna</option></select></label><label>Alineación<select value={b.alineacion} onChange={e=>editar({alineacion:e.target.value as Bloque['alineacion']})}><option value="left">Izquierda</option><option value="center">Centro</option><option value="right">Derecha</option></select></label><label>Tamaño: {b.tamano} pt<input type="range" min={8} max={24} value={b.tamano} onChange={e=>editar({tamano:Number(e.target.value)})}/></label><label className="config-institucional__check"><input type="checkbox" checked={b.negrita} onChange={e=>editar({negrita:e.target.checked})}/>Negrita</label></div></div>}
 </div>;
}
