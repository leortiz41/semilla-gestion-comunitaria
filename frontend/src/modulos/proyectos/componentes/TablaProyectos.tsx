import {useState} from 'react';
import {FolderOpen,Pencil,Search,RefreshCw} from 'lucide-react';
import type {ProyectoAdministrativo} from '../../../lib/api';
export default function TablaProyectos({proyectos,moneda,categorias,estados,puedeGestionar,guardando,onAbrir,onEditar,onActualizar}:{proyectos:ProyectoAdministrativo[];moneda:string;categorias:Record<string,string>;estados:Record<string,string>;puedeGestionar:boolean;guardando:boolean;onAbrir:(p:ProyectoAdministrativo)=>void;onEditar:(p:ProyectoAdministrativo)=>void;onActualizar:()=>void}){
 const [buscar,setBuscar]=useState(''),[comunidad,setComunidad]=useState(''),[area,setArea]=useState(''),[estado,setEstado]=useState(''),[pagina,setPagina]=useState(1),[limite,setLimite]=useState(10);
 const normalizar=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('es').trim();
 const opciones=(valores:string[])=>Array.from(new Set(valores)).sort((a,b)=>a.localeCompare(b,'es'));
 const filtrados=proyectos.filter(p=>(!comunidad||p.comunidad===comunidad)&&(!area||p.tipo===area)&&(!estado||p.estado===estado)&&normalizar([p.nombre,p.comunidad,p.tipo,categorias[p.tipo],...p.donantes].join(' ')).includes(normalizar(buscar)));
 const paginas=Math.max(1,Math.ceil(filtrados.length/limite)),actual=Math.min(pagina,paginas);
 const monto=(p:ProyectoAdministrativo)=>new Intl.NumberFormat('es-HN',{minimumFractionDigits:2,maximumFractionDigits:2}).format(Number(p.presupuesto))+' '+moneda;
 return <section className="proyectos-tabla" aria-label="Listado de proyectos">
 <div className="proyectos-tabla__filtros">
 <label>Buscar proyecto<div className="proyectos-tabla__buscar"><Search size={17} aria-hidden="true"/><input type="search" value={buscar} placeholder="Nombre, comunidad o donante" onChange={e=>{setBuscar(e.target.value);setPagina(1);}}/></div></label>
 <label>Comunidad<select value={comunidad} onChange={e=>{setComunidad(e.target.value);setPagina(1);}}><option value="">Todas</option>{opciones(proyectos.map(p=>p.comunidad)).map(c=><option key={c}>{c}</option>)}</select></label>
 <label>Área<select value={area} onChange={e=>{setArea(e.target.value);setPagina(1);}}><option value="">Todas</option>{opciones(proyectos.map(p=>p.tipo)).map(c=><option key={c} value={c}>{categorias[c]??c}</option>)}</select></label>
 <label>Estado<select value={estado} onChange={e=>{setEstado(e.target.value);setPagina(1);}}><option value="">Todos</option>{opciones(proyectos.map(p=>p.estado)).map(c=><option key={c} value={c}>{estados[c]??c}</option>)}</select></label>
 <button type="button" className="proyectos-accion" onClick={()=>{setBuscar('');setComunidad('');setArea('');setEstado('');setPagina(1);}}>Limpiar</button>
 <button type="button" className="proyectos-accion" onClick={onActualizar}><RefreshCw size={16} aria-hidden="true"/>Actualizar</button>
 </div>
 <div className="proyectos-tabla__scroll"><table><thead><tr>{['Proyecto','Comunidad / Área','Estado','Presupuesto','Donantes','Acciones'].map(t=><th scope="col" key={t}>{t}</th>)}</tr></thead><tbody>{filtrados.slice((actual-1)*limite,actual*limite).map(p=><tr key={p.id}>
 <td><strong>{p.nombre}</strong></td><td>{p.comunidad}<small>{categorias[p.tipo]??p.tipo}</small></td><td><span className="proyectos-tabla__estado" data-estado={p.estado}>{estados[p.estado]??p.estado}</span></td><td className="proyectos-tabla__monto">{monto(p)}</td><td>{p.donantes.join(', ')||'Por asignar'}</td><td><div className="proyectos-tabla__acciones"><button type="button" className="proyectos-accion proyectos-accion--principal" onClick={()=>onAbrir(p)}><FolderOpen size={16} aria-hidden="true"/>Abrir</button>{puedeGestionar&&p.estado!=='FINALIZADO'&&<button type="button" className="proyectos-accion" disabled={guardando} onClick={()=>onEditar(p)}><Pencil size={16} aria-hidden="true"/>Editar</button>}</div></td>
 </tr>)}</tbody></table>{!filtrados.length&&<p className="proyectos-tabla__vacio">No hay proyectos que coincidan con los filtros.</p>}</div>
 <footer><label>Filas por página <select value={limite} onChange={e=>{setLimite(Number(e.target.value));setPagina(1);}}>{[10,20,50].map(n=><option key={n}>{n}</option>)}</select></label><span>{filtrados.length?(actual-1)*limite+1:0}–{Math.min(actual*limite,filtrados.length)} de {filtrados.length}</span><div className="proyectos-tabla__acciones"><button className="proyectos-accion" type="button" disabled={actual<=1} onClick={()=>setPagina(actual-1)}>Anterior</button><span>{actual}/{paginas}</span><button className="proyectos-accion" type="button" disabled={actual>=paginas} onClick={()=>setPagina(actual+1)}>Siguiente</button></div></footer>
 </section>;
}
