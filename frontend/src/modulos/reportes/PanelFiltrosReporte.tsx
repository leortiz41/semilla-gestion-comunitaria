import type {Id} from './consultarReporte';
import type {useFiltrosReporte} from './useFiltrosReporte';
export default function PanelFiltrosReporte({id,filtrosReporte}:{id:Id; filtrosReporte:ReturnType<typeof useFiltrosReporte>}){
 const {valoresFiltro,filtros,setFiltros,setPagina,desde,setDesde,hasta,setHasta,limpiar,periodoValido}=filtrosReporte;
 return <><div className="reportes-filtros">{valoresFiltro.map(c=><label key={c.nombre}>{c.nombre}<select value={filtros[c.nombre]||''} onChange={e=>{setFiltros(v=>({...v,[c.nombre]:e.target.value}));setPagina(1);}}><option value="">Todos</option>{c.valores.map(v=><option key={v} value={v}>{v}</option>)}</select></label>)}{(id==='evidencias'||id==='consolidado')&&<><label>Desde<input type="date" value={desde} onChange={e=>{setDesde(e.target.value);setPagina(1);}}/></label><label>Hasta<input type="date" value={hasta} onChange={e=>{setHasta(e.target.value);setPagina(1);}}/></label></>}<button type="button" className="secondary-button" onClick={limpiar}>Limpiar filtros</button></div>{!periodoValido&&<p role="alert">La fecha inicial no puede ser posterior a la final.</p>}</>;
}
