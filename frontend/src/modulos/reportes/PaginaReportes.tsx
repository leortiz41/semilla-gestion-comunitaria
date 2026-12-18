import {useEffect,useMemo,useState} from 'react';
import {createPortal} from 'react-dom';
import {listarComunidades,obtenerProyectosAdministrativos,obtenerIndiceFotografias,type UsuarioSesion} from '../../lib/api';
import '../../estilos/modulos/reportes/reportes.css';
type Fila=string[];
type Informe={titulo:string;columnas:string[];filas:Fila[]};
const catalogo=[
 {id:'proyectos',titulo:'Cartera de proyectos',permiso:'proyectos.ver'},
 {id:'comunidades',titulo:'Cobertura de comunidades',permiso:'comunidades.ver'},
 {id:'evidencias',titulo:'Índice de evidencias',permiso:'evidencias.ver'},
] as const;
type Id=typeof catalogo[number]['id'];
async function consultar(token:string,id:Id):Promise<Informe>{
 if(id==='proyectos'){
  const d=await obtenerProyectosAdministrativos(token);
  return {titulo:'Cartera de proyectos',columnas:['Proyecto','Comunidad','Tipo','Estado','Inicio','Fin','Presupuesto ('+d.moneda+')'],filas:d.proyectos.map(p=>[p.nombre,p.comunidad,p.tipo,p.estado,p.fechaInicio,p.fechaFin??'',String(p.presupuesto)])};
 }
 if(id==='comunidades'){
  const d=await listarComunidades(token);
  return {titulo:'Cobertura de comunidades',columnas:['Comunidad','Zona','Municipio','Departamento','Estado'],filas:d.comunidades.map(c=>[c.nombre,c.nombreZona??'',c.municipio,c.departamento,c.activo?'Activa':'Inactiva'])};
 }
 const d=await obtenerIndiceFotografias(token);
 return {titulo:'Índice de evidencias',columnas:['Proyecto','Comunidad','Actividad','Fecha','Revisión','Evidencias'],filas:d.avances.map(a=>[a.proyecto,a.comunidad,a.actividad,a.fecha,a.estadoRevision,String(a.cantidadEvidencias)])};
}
function celdaCsv(v:string){const seguro=/^[\s]*[=+@-]|^[\t\r\n]/.test(v)?"'"+v:v;return '"'+seguro.replaceAll('"','""')+'"';}
function exportar(informe:Informe,filas:Fila[]){
 const csv='\uFEFF'+[informe.columnas,...filas].map(f=>f.map(celdaCsv).join(',')).join('\r\n');
 const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download='semilla-'+informe.titulo.toLowerCase().replaceAll(' ','-')+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export default function PaginaReportes({token,usuario,nombreInstitucional,logo}:{token:string;usuario:UsuarioSesion;nombreInstitucional:string;logo?:string|null}){
 const opciones=catalogo.filter(c=>usuario.permisos.includes(c.permiso)||(c.id==='evidencias'&&usuario.permisos.includes('evidencias.gestionar')));
 const [id,setId]=useState<Id|null>(opciones[0]?.id??null);
 const [resultado,setResultado]=useState<{id:Id;token:string;informe:Informe}|null>(null);
 const [error,setError]=useState('');
 const [busqueda,setBusqueda]=useState('');
 const [pagina,setPagina]=useState(1);
 const [revision,setRevision]=useState(0);
 const autorizado=opciones.some(c=>c.id===id);
 useEffect(()=>{let activo=true;setResultado(null);setError('');
  if(id&&autorizado)consultar(token,id).then(informe=>{if(activo)setResultado({id,token,informe});},()=>{if(activo)setError('No fue posible consultar el reporte.');});
  return()=>{activo=false;};
 },[id,token,revision,autorizado]);
 const informe=autorizado&&resultado?.id===id&&resultado.token===token?resultado.informe:null;
 const filas=useMemo(()=>informe?.filas.filter(f=>f.some(c=>c.toLocaleLowerCase('es-HN').includes(busqueda.trim().toLocaleLowerCase('es-HN'))))??[],[informe,busqueda]);
 const paginas=Math.max(1,Math.ceil(filas.length/25));const actual=Math.min(pagina,paginas);
 function tabla(registros:Fila[]){return <table><thead><tr>{informe?.columnas.map(c=><th key={c} scope="col">{c}</th>)}</tr></thead><tbody>{registros.map((f,i)=><tr key={i}>{f.map((c,j)=><td key={j}>{c}</td>)}</tr>)}</tbody></table>;}
 return <section className="reportes-centro">
  <header><p className="eyebrow">Administración / Reportes</p><h1>Centro de reportes</h1><p>Consulta, imprime y exporta información autorizada de tu organización.</p></header>
  <div className="reportes-catalogo">{opciones.map(c=><button type="button" key={c.id} className={'panel-card reportes-opcion'+(id===c.id?' activa':'')} aria-pressed={id===c.id} onClick={()=>{setId(c.id);setBusqueda('');setPagina(1);}}>{c.titulo}</button>)}</div>
  {!opciones.length&&<p>No tienes permisos para consultar los reportes disponibles.</p>}
  {id&&autorizado&&<article className="panel-card reportes-panel">
   <div className="reportes-barra"><label>Buscar en el reporte<input value={busqueda} onChange={e=>{setBusqueda(e.target.value);setPagina(1);}} placeholder="Proyecto, comunidad, estado…"/></label>
   <button type="button" className="secondary-button" onClick={()=>setRevision(v=>v+1)}>Actualizar</button>
   <button type="button" className="secondary-button" disabled={!informe||!filas.length} onClick={()=>informe&&exportar(informe,filas)}>Exportar CSV</button>
   <button type="button" className="primary-button" disabled={!informe||!filas.length} onClick={()=>window.print()}>Imprimir / PDF</button></div>
   {error?<p role="alert">{error}</p>:!informe?<p role="status">Consultando reporte…</p>:<>
    <h2>{informe.titulo}</h2><p>{filas.length} registros coincidentes</p>
    <div className="reportes-tabla">{tabla(filas.slice((actual-1)*25,actual*25))}</div>
    {!filas.length&&<p>No hay registros para los filtros seleccionados.</p>}
    <div className="reportes-paginas"><button type="button" className="secondary-button" disabled={actual===1} onClick={()=>setPagina(actual-1)}>Anterior</button><span>Página {actual} de {paginas}</span><button type="button" className="secondary-button" disabled={actual===paginas} onClick={()=>setPagina(actual+1)}>Siguiente</button></div>
   </>}
  </article>}
  {informe&&createPortal(<section className="semilla-reporte-impreso"><header>{logo&&<img src={logo} alt="Logo institucional"/>}<div><h1>{nombreInstitucional}</h1><h2>{informe.titulo}</h2></div></header><p>Emitido por: {usuario.nombre||usuario.email} · {new Date().toLocaleString('es-HN')}</p><p>Registros: {filas.length} · Búsqueda: {busqueda.trim()||'Sin filtro'}</p>{tabla(filas)}<footer>SEMILLA · Reporte informativo generado desde el sistema.</footer></section>,document.body)}
 </section>;
}
