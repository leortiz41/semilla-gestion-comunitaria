import { descargarArchivo } from './archivoReporte';
import ResumenCartera,{estadoCartera,formatoMonto} from './ResumenCartera';
import HistorialReportes from './HistorialReportes';
import {useRegistrarInforme} from './SesionReportes';
import BotonExcel from './BotonExcel';
import {useEffect,useMemo,useState} from 'react';
import BotonDocumento from '../../componentes/documentos/BotonDocumento';
import {listarComunidades,obtenerProyectosAdministrativos,obtenerIndiceFotografias,type UsuarioSesion,type AvanceConFotografias} from '../../lib/api';
import '../../estilos/modulos/reportes/reportes.css';
import InformeConsolidado from './InformeConsolidado';
import ResumenDocumento from '../../componentes/documentos/ResumenDocumento';
type Fila=string[];
type Informe={moneda?:string;titulo:string;columnas:string[];filas:Fila[];avances?:AvanceConFotografias[]};
const catalogo=[
 {id:'proyectos',titulo:'Cartera de proyectos',categoria:'Gestión de proyectos',descripcion:'Estado, fechas y presupuesto de los proyectos.',permiso:'proyectos.ver'},
 {id:'comunidades',titulo:'Cobertura de comunidades',categoria:'Impacto comunitario',descripcion:'Cobertura territorial y estado de comunidades.',permiso:'comunidades.ver'},
 {id:'evidencias',titulo:'Índice de evidencias',categoria:'Seguimiento',descripcion:'Consulta y exportación de registros de avances.',permiso:'evidencias.ver'},
 {id:'consolidado',titulo:'Informe fotográfico consolidado',categoria:'Documentación fotográfica',descripcion:'Selecciona fotografías de varias actividades y aplica el diseño de Studio.',permiso:'evidencias.ver'},
] as const;
type Id=typeof catalogo[number]['id'];
async function consultar(token:string,id:Id):Promise<Informe>{
 if(id==='proyectos'){
  const d=await obtenerProyectosAdministrativos(token);
  return {moneda:d.moneda,titulo:'Cartera de proyectos',columnas:['Proyecto','Comunidad','Tipo','Estado','Inicio','Fin','Presupuesto ('+d.moneda+')'],filas:d.proyectos.map(p=>[p.nombre,p.comunidad,p.tipo,p.estado,p.fechaInicio,p.fechaFin??'',String(p.presupuesto)])};
 }
 if(id==='comunidades'){
  const d=await listarComunidades(token);
  return {titulo:'Cobertura de comunidades',columnas:['Comunidad','Zona','Municipio','Departamento','Estado'],filas:d.comunidades.map(c=>[c.nombre,c.nombreZona??'',c.municipio,c.departamento,c.activo?'Activa':'Inactiva'])};
 }
 const d=await obtenerIndiceFotografias(token);
 return {titulo:id==='consolidado'?'Informe fotográfico consolidado':'Índice de evidencias',columnas:['Proyecto','Comunidad','Actividad','Fecha','Revisión','Evidencias'],avances:d.avances,filas:d.avances.map(a=>[a.proyecto,a.comunidad,a.actividad,a.fecha,a.estadoRevision,String(a.cantidadEvidencias)])};
}
function celdaCsv(v:string){const seguro=/^[\s]*[=+@-]|^[\t\r\n]/.test(v)?"'"+v:v;return '"'+seguro.replaceAll('"','""')+'"';}
function exportar(informe:Informe,filas:Fila[]){
 const csv='\uFEFF'+[informe.columnas,...filas].map(f=>f.map(celdaCsv).join(',')).join('\r\n');
 const archivo=new Blob([csv],{type:'text/csv;charset=utf-8'});
 const nombre='semilla-'+informe.titulo.toLowerCase().replaceAll(' ','-')+'.csv';
 descargarArchivo(archivo,nombre);
 return {archivo,nombre};

}
export default function PaginaReportes({token,usuario,nombreInstitucional}:{token:string;usuario:UsuarioSesion;nombreInstitucional:string;logo?:string|null}){
 const registrar=useRegistrarInforme();
 const [portada,setPortada]=useState(true);
 const opciones=catalogo.filter(c=>usuario.permisos.includes(c.permiso)||(c.permiso==='evidencias.ver'&&usuario.permisos.includes('evidencias.gestionar')));
 const [id,setId]=useState<Id|null>(opciones[0]?.id??null);
 const [resultado,setResultado]=useState<{id:Id;token:string;informe:Informe}|null>(null);
 const [error,setError]=useState('');
 const [busqueda,setBusqueda]=useState('');
 const [filtros,setFiltros]=useState<Record<string,string>>({});
 const [desde,setDesde]=useState(''),[hasta,setHasta]=useState('');
 const [pagina,setPagina]=useState(1);
 const [revision,setRevision]=useState(0);
 const autorizado=opciones.some(c=>c.id===id);
 useEffect(()=>{let activo=true;setResultado(null);setError('');
  if(id&&autorizado)consultar(token,id).then(informe=>{if(activo)setResultado({id,token,informe});},()=>{if(activo)setError('No fue posible consultar el reporte.');});
  return()=>{activo=false;};
 },[id,token,revision,autorizado]);
 const informe=autorizado&&resultado?.id===id&&resultado.token===token?resultado.informe:null;
 const columnasFiltro=useMemo(()=>informe?.columnas.map((nombre,i)=>({nombre,i})).filter(c=>['Proyecto','Comunidad','Tipo','Estado','Zona','Municipio','Departamento','Revisión','Actividad'].includes(c.nombre))??[],[informe]);
 const valoresFiltro=useMemo(()=>columnasFiltro.map(c=>({...c,valores:[...new Set(informe?.filas.map(f=>f[c.i]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es'))})),[informe,columnasFiltro]);
 const periodoValido=!desde||!hasta||desde<=hasta;
 const indices=useMemo(()=>{if(!informe||!periodoValido)return [];const fecha=informe.columnas.indexOf('Fecha');return informe.filas.flatMap((f,i)=>{const texto=f.some(c=>c.toLocaleLowerCase('es-HN').includes(busqueda.trim().toLocaleLowerCase('es-HN')));const coincide=Object.entries(filtros).every(([k,v])=>!v||f[informe.columnas.indexOf(k)]===v);const dia=fecha>=0?f[fecha].slice(0,10):'';return texto&&coincide&&(fecha<0||((!desde||dia>=desde)&&(!hasta||dia<=hasta)))?[i]:[];});},[informe,busqueda,filtros,desde,hasta,periodoValido]);
 const filas=useMemo(()=>indices.map(i=>informe!.filas[i]),[indices,informe]);
 const avances=useMemo(()=>informe?.avances?indices.map(i=>informe.avances![i]):[],[informe,indices]);
 const resumenFiltros=[busqueda.trim()&&'Búsqueda: '+busqueda.trim(),...Object.entries(filtros).filter(([,v])=>v).map(([k,v])=>k+': '+v),desde&&'Desde: '+desde,hasta&&'Hasta: '+hasta].filter(Boolean).join(' · ')||'Sin filtros';
 const periodo=desde||hasta?(desde||'Inicio')+' a '+(hasta||'la fecha'):'Corte al '+new Date().toLocaleDateString('es-HN');
 function limpiar(){setBusqueda('');setFiltros({});setDesde('');setHasta('');setPagina(1);}
 const indicadores=useMemo(()=>{
  if(!informe)return [];
  const distintos=(nombre:string)=>{const i=informe.columnas.indexOf(nombre);return new Set(filas.map(f=>f[i]).filter(Boolean)).size;};
  if((id==='evidencias'||id==='consolidado'))return [{etiqueta:'Avances',valor:avances.length},{etiqueta:'Proyectos',valor:new Set(avances.map(a=>a.proyectoId)).size},{etiqueta:'Avances validados',valor:avances.filter(a=>a.estadoRevision==='VALIDADO').length},{etiqueta:'Evidencias registradas',valor:avances.reduce((n,a)=>n+a.cantidadEvidencias,0)}];
  if(id==='comunidades')return [{etiqueta:'Comunidades',valor:filas.length},{etiqueta:'Activas',valor:filas.filter(f=>f[4]==='Activa').length},{etiqueta:'Municipios (nombres)',valor:distintos('Municipio')},{etiqueta:'Departamentos',valor:distintos('Departamento')}];
  return [{etiqueta:'Proyectos',valor:filas.length},{etiqueta:'Comunidades (nombres)',valor:distintos('Comunidad')},{etiqueta:'Tipos de proyecto',valor:distintos('Tipo')},{etiqueta:'Estados presentes',valor:distintos('Estado')}];
 },[id,informe,filas,avances]);
 const paginas=Math.max(1,Math.ceil(filas.length/25));const actual=Math.min(pagina,paginas);
 function tabla(registros:Fila[],impresion=false){
  const cartera=impresion&&id==='proyectos';
  function mostrar(valor:string,columna:number){
   if(!cartera)return valor;
   if(!valor.trim())return '—';
   if(columna===3)return estadoCartera(valor);
   if(columna===4||columna===5)return valor.slice(0,10).split('-').reverse().join('/');
   if(columna===6&&Number.isFinite(Number(valor)))return formatoMonto(Number(valor));
   return valor;
  }
  return <table className={cartera?'documento-cartera':undefined}><thead><tr>{informe?.columnas.map(c=><th key={c} scope="col">{c}</th>)}</tr></thead><tbody>{registros.map((f,i)=><tr key={i}>{f.map((c,j)=><td key={j}>{mostrar(c,j)}</td>)}</tr>)}</tbody></table>;}
 return <section className="reportes-centro">
  <header><p className="eyebrow">Administración / Reportes</p><h1>Centro de reportes</h1><p>Consulta, imprime y exporta información autorizada de tu organización.</p></header>
  <HistorialReportes/>
  <div className="reportes-catalogo">{opciones.map(c=><button type="button" key={c.id} className={'panel-card reportes-opcion'+(id===c.id?' activa':'')} aria-pressed={id===c.id} onClick={()=>{setId(c.id);limpiar();}}><span className="reportes-categoria">{c.categoria}</span><strong>{c.titulo}</strong><span className="reportes-descripcion">{c.descripcion}</span></button>)}</div>
  {!opciones.length&&<p>No tienes permisos para consultar los reportes disponibles.</p>}
  {id&&autorizado&&<article className="panel-card reportes-panel">
   <div className="reportes-filtros">{valoresFiltro.map(c=><label key={c.nombre}>{c.nombre}<select value={filtros[c.nombre]||''} onChange={e=>{setFiltros(v=>({...v,[c.nombre]:e.target.value}));setPagina(1);}}><option value="">Todos</option>{c.valores.map(v=><option key={v} value={v}>{v}</option>)}</select></label>)}{(id==='evidencias'||id==='consolidado')&&<><label>Desde<input type="date" value={desde} onChange={e=>{setDesde(e.target.value);setPagina(1);}}/></label><label>Hasta<input type="date" value={hasta} onChange={e=>{setHasta(e.target.value);setPagina(1);}}/></label></>}<button type="button" className="secondary-button" onClick={limpiar}>Limpiar filtros</button></div>{!periodoValido&&<p role="alert">La fecha inicial no puede ser posterior a la final.</p>}
   <label><input type="checkbox" checked={portada} onChange={e=>setPortada(e.target.checked)}/> Incluir portada institucional en PDF</label>
   <div className="reportes-barra"><label>Buscar en el reporte<input value={busqueda} onChange={e=>{setBusqueda(e.target.value);setPagina(1);}} placeholder="Proyecto, comunidad, estado…"/></label>
   <button type="button" className="secondary-button" onClick={()=>setRevision(v=>v+1)}>Actualizar</button>
   {informe&&id!=='consolidado'&&<BotonExcel datos={{institucion:nombreInstitucional,titulo:informe.titulo,filtros:resumenFiltros,indicadores,columnas:informe.columnas,filas}}/>}
   <button type="button" className="secondary-button" disabled={!informe||!filas.length} onClick={()=>{if(informe){const archivo=exportar(informe,filas);registrar?.({tipo:'CSV',titulo:id==='consolidado'?'Índice de evidencias':informe.titulo,filtros:resumenFiltros,...archivo});}}}>{id==='consolidado'?'Exportar índice CSV':'Exportar CSV'}</button>
   {informe&&id!=='consolidado'&&<BotonDocumento portada={portada?{periodo,proyecto:filtros.Proyecto,
    resumen:id==='proyectos'?<ResumenCartera filas={filas} moneda={informe.moneda??''}/>:<ResumenDocumento indicadores={indicadores} contexto=""/>,
    alcance:resumenFiltros==='Sin filtros'?'Todos los registros autorizados':resumenFiltros}:undefined}
    onVista={captura=>registrar?.({tipo:'Vista PDF',titulo:informe.titulo,filtros:resumenFiltros,captura})} titulo={informe.titulo} etiqueta="Vista previa del reporte / PDF" disabled={!filas.length||filas.length>200}>{!portada&&<ResumenDocumento indicadores={indicadores} contexto={resumenFiltros}/>}<h3>{id==='proyectos'?'Detalle de la cartera':'Detalle de registros'}</h3>{portada&&id==='proyectos'&&<p>Tipos de proyecto · {indicadores[2].valor} &nbsp; | &nbsp; Estados presentes · {indicadores[3].valor}</p>}{tabla(filas,true)}<p>Alcance: información disponible según los permisos y filtros aplicados.</p></BotonDocumento>}</div>
   {error?<p role="alert">{error}</p>:!informe?<p role="status">Consultando reporte…</p>:<>
    <h2>{informe.titulo}</h2><p>{filas.length} registros coincidentes</p>{filas.length>200&&<p>Para imprimir, reducí los filtros a 200 registros o menos. La exportación conserva todos los resultados filtrados.</p>}{id==='consolidado'&&<InformeConsolidado portada={portada} key={token+':'+revision} token={token} avances={avances} institucion={nombreInstitucional} filtros={resumenFiltros}/>}
    {id!=='consolidado'&&<><div className="reportes-tabla">{tabla(filas.slice((actual-1)*25,actual*25))}</div>
    {!filas.length&&<p>No hay registros para los filtros seleccionados.</p>}
    <div className="reportes-paginas"><button type="button" className="secondary-button" disabled={actual===1} onClick={()=>setPagina(actual-1)}>Anterior</button><span>Página {actual} de {paginas}</span><button type="button" className="secondary-button" disabled={actual===paginas} onClick={()=>setPagina(actual+1)}>Siguiente</button></div></>}
   </>}
  </article>}
 </section>;
}
