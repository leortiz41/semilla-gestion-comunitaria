import {useState,type ReactNode} from 'react';
type Columna<T>={titulo:string;celda:(fila:T)=>ReactNode;moneda?:boolean};
export default function TablaFinanciera<T extends {id:string}>({titulo,filas,columnas,textoBusqueda,fecha,proyecto,estado}:{titulo:string;filas:T[];columnas:Columna<T>[];textoBusqueda:(f:T)=>string;fecha:(f:T)=>string;proyecto:(f:T)=>string;estado?:(f:T)=>string}){
 const [buscar,setBuscar]=useState(''),[proy,setProy]=useState(''),[est,setEst]=useState(''),[desde,setDesde]=useState(''),[hasta,setHasta]=useState(''),[pagina,setPagina]=useState(1),[limite,setLimite]=useState(10);
 const proyectos=Array.from(new Set(filas.map(proyecto))).sort((a,b)=>a.localeCompare(b,'es'));
 const estados=estado?Array.from(new Set(filas.map(estado))).sort():[];
 const invalidas=!!(desde&&hasta&&desde>hasta);
 const normalizar=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('es');
 const visibles=invalidas?[]:filas.filter(f=>normalizar(textoBusqueda(f)).includes(normalizar(buscar.trim()))&&(!proy||proyecto(f)===proy)&&(!est||estado?.(f)===est)&&(!desde||fecha(f)>=desde)&&(!hasta||fecha(f)<=hasta));
 const paginas=Math.max(1,Math.ceil(visibles.length/limite)),actual=Math.min(pagina,paginas);
 return <section className="pagos-tabla-panel" aria-label={titulo}>
 <header><h3>{titulo}</h3><span>{filas.length} registros cargados</span></header>
 <div className="pagos-tabla-filtros">
 <label>Buscar<input type="search" placeholder="Buscar concepto, proyecto o beneficiario" value={buscar} onChange={e=>{setBuscar(e.target.value);setPagina(1)}}/></label>
 <label>Proyecto<select value={proy} onChange={e=>{setProy(e.target.value);setPagina(1)}}><option value="">Todos</option>{proyectos.map(p=><option key={p}>{p}</option>)}</select></label>
 {estado&&<label>Estado o método<select value={est} onChange={e=>{setEst(e.target.value);setPagina(1)}}><option value="">Todos</option>{estados.map(e=><option key={e}>{e}</option>)}</select></label>}
 <label>Desde<input type="date" value={desde} onChange={e=>{setDesde(e.target.value);setPagina(1)}}/></label>
 <label>Hasta<input type="date" value={hasta} onChange={e=>{setHasta(e.target.value);setPagina(1)}}/></label>
 <button type="button" onClick={()=>{setBuscar('');setProy('');setEst('');setDesde('');setHasta('');setPagina(1)}}>Limpiar filtros</button>
 </div>{invalidas&&<p role="alert">La fecha inicial no puede ser posterior a la final.</p>}
 <div className="pagos-tabla-scroll"><table><thead><tr>{columnas.map(c=><th scope="col" key={c.titulo} className={c.moneda?'pagos-tabla-moneda':undefined}>{c.titulo}</th>)}</tr></thead><tbody>{visibles.slice((actual-1)*limite,actual*limite).map(f=><tr key={f.id}>{columnas.map(c=><td key={c.titulo} className={c.moneda?'pagos-tabla-moneda':undefined}>{c.celda(f)}</td>)}</tr>)}</tbody></table>{!visibles.length&&<p className="pagos-tabla-vacia">No hay registros que coincidan con los filtros.</p>}</div>
 <footer><label>Filas por página <select value={limite} onChange={e=>{setLimite(Number(e.target.value));setPagina(1)}}>{[10,20,50].map(n=><option key={n}>{n}</option>)}</select></label><span>{visibles.length?((actual-1)*limite+1):0}–{Math.min(actual*limite,visibles.length)} de {visibles.length}</span><div className="pagos-tabla-acciones"><button type="button" disabled={actual<=1} onClick={()=>setPagina(actual-1)}>Anterior</button><span>{actual}/{paginas}</span><button type="button" disabled={actual>=paginas} onClick={()=>setPagina(actual+1)}>Siguiente</button></div></footer>
 </section>;
}
