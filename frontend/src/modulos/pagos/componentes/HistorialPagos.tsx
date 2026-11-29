import {useMemo,useState} from 'react';
import type {Abono} from '../tipos/pagos.types';
import {dinero,fechaSolicitud} from '../utilidades/formatoFinanciero';
export default function HistorialPagos({pagos}:{pagos:Abono[]}){
 const [busqueda,setBusqueda]=useState(''),[estado,setEstado]=useState(''),[desde,setDesde]=useState(''),[hasta,setHasta]=useState(''),[pagina,setPagina]=useState(1);
 const visibles=useMemo(()=>pagos.filter(p=>(!estado||p.estado===estado)&&(!desde||p.fecha>=desde)&&(!hasta||p.fecha<=hasta)&&p.proyecto.toLocaleLowerCase('es').includes(busqueda.trim().toLocaleLowerCase('es'))),[pagos,estado,desde,hasta,busqueda]);
 const paginas=Math.max(1,Math.ceil(visibles.length/20)),actual=Math.min(pagina,paginas);
 const total=(e:string)=>dinero(visibles.filter(p=>p.estado===e).reduce((n,p)=>n+Math.round(p.monto*100),0)/100);
 return <section className="pagos-historial"><h2>Historial de pagos</h2><p>Movimientos recientes registrados y confirmados. Consulta hasta los últimos 250 registros disponibles.</p>
 <div className="pagos-indicadores"><article><span>Movimientos filtrados</span><strong>{visibles.length}</strong></article><article><span>Registrado sin confirmar</span><strong>{total('REGISTRADO')}</strong></article><article><span>Confirmado</span><strong>{total('CONFIRMADO')}</strong></article></div>
 <div className="pagos-historial__filtros"><label>Proyecto<input type="search" value={busqueda} onChange={e=>{setBusqueda(e.target.value);setPagina(1)}}/></label><label>Estado<select value={estado} onChange={e=>{setEstado(e.target.value);setPagina(1)}}><option value="">Todos</option>{Array.from(new Set(pagos.map(p=>p.estado))).map(e=><option key={e}>{e}</option>)}</select></label><label>Desde<input type="date" value={desde} onChange={e=>{setDesde(e.target.value);setPagina(1)}}/></label><label>Hasta<input type="date" value={hasta} onChange={e=>{setHasta(e.target.value);setPagina(1)}}/></label><button type="button" onClick={()=>{setBusqueda('');setEstado('');setDesde('');setHasta('');setPagina(1)}}>Limpiar filtros</button></div>
 {desde&&hasta&&desde>hasta&&<p role="alert">La fecha inicial no puede ser posterior a la final.</p>}
 <div className="pagos-historial__tabla"><table><thead><tr><th>Fecha</th><th>Proyecto</th><th>Monto</th><th>Estado</th></tr></thead><tbody>{visibles.slice((actual-1)*20,actual*20).map(p=><tr key={p.id}><td>{fechaSolicitud(p.fecha)}</td><td>{p.proyecto}</td><td>{dinero(p.monto)}</td><td>{p.estado}</td></tr>)}</tbody></table></div>{!visibles.length&&<p>No hay pagos para estos filtros.</p>}
 <div className="pagos-flujo__acciones"><button type="button" disabled={actual<=1} onClick={()=>setPagina(actual-1)}>Anterior</button><span>Página {actual} de {paginas}</span><button type="button" disabled={actual>=paginas} onClick={()=>setPagina(actual+1)}>Siguiente</button></div></section>;
}
