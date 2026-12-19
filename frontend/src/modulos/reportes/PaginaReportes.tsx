import Boton from '../../shared/componentes/boton/Boton';
import InformeFinancieroPDF,{CifrasFinancierasPDF} from './InformeFinancieroPDF';
import PanelFinanciero from './PanelFinanciero';
import PanelFiltrosReporte from './PanelFiltrosReporte';
import TablaReporte from './TablaReporte';
import { calcularIndicadores } from './indicadoresReporte';
import { useFiltrosReporte } from './useFiltrosReporte';
import { exportar } from './archivoReporte';
import {resumirCartera} from './cartera';
import {catalogo,consultar,type Id,type Informe} from './consultarReporte';
import ResumenCartera from './ResumenCartera';
import HistorialReportes from './HistorialReportes';
import {useRegistrarInforme} from './SesionReportes';
import BotonExcel from './BotonExcel';
import {useEffect,useMemo,useState} from 'react';
import BotonDocumento from '../../componentes/documentos/BotonDocumento';
import type {UsuarioSesion} from '../../lib/api';
import '../../estilos/modulos/reportes/reportes.css';
import InformeConsolidado from './InformeConsolidado';
import ResumenDocumento from '../../componentes/documentos/ResumenDocumento';
export default function PaginaReportes({token,usuario,nombreInstitucional}:{token:string;usuario:UsuarioSesion;nombreInstitucional:string;logo?:string|null}){
 const registrar=useRegistrarInforme();
 const [portada,setPortada]=useState(true);
 const opciones=catalogo.filter(c=>c.id==='financiero'?usuario.roles.some(r=>r==='ADMINISTRADOR'||r==='COORDINADOR')&&['pagos.ver','pagos.gestionar','proyectos.ver'].every(p=>usuario.permisos.includes(p)):usuario.permisos.includes(c.permiso)||(c.permiso==='evidencias.ver'&&usuario.permisos.includes('evidencias.gestionar')));
 const [id,setId]=useState<Id|null>(opciones[0]?.id??null);
 const [resultado,setResultado]=useState<{id:Id;token:string;informe:Informe}|null>(null);
 const [error,setError]=useState('');
 const [revision,setRevision]=useState(0);
 const autorizado=opciones.some(c=>c.id===id);
 useEffect(()=>{let activo=true;setResultado(null);setError('');
  if(id&&autorizado)consultar(token,id).then(informe=>{if(activo)setResultado({id,token,informe});},()=>{if(activo)setError('No fue posible consultar el reporte.');});
  return()=>{activo=false;};
 },[id,token,revision,autorizado]);
 const informe=autorizado&&resultado?.id===id&&resultado.token===token?resultado.informe:null;
 const filtrosReporte=useFiltrosReporte(informe);
 const {busqueda,setBusqueda,filtros,pagina,setPagina,indices,filas,avances,resumenFiltros,periodo,limpiar}=filtrosReporte;
 const cartera=useMemo(()=>resumirCartera(informe?.proyectos?indices.map(i=>informe.proyectos![i]):[]),[informe,indices]);
 const indicadores=useMemo(()=>calcularIndicadores(id,informe,filas,avances,cartera),[id,informe,filas,avances,cartera]);
 const paginas=Math.max(1,Math.ceil(filas.length/25));const actual=Math.min(pagina,paginas);
 return <section className="reportes-centro">
  <header><p className="eyebrow">Administración / Reportes</p><h1>Centro de reportes</h1><p>Consulta, imprime y exporta información autorizada de tu organización.</p></header>
  <HistorialReportes/>
  <div className="reportes-catalogo">{opciones.map(c=><button type="button" key={c.id} className={'panel-card reportes-opcion'+(id===c.id?' activa':'')} aria-pressed={id===c.id} onClick={()=>{setId(c.id);limpiar();}}><span className="reportes-categoria">{c.categoria}</span><strong>{c.titulo}</strong><span className="reportes-descripcion">{c.descripcion}</span></button>)}</div>
  {!opciones.length&&<p>No tienes permisos para consultar los reportes disponibles.</p>}
  {id&&autorizado&&<article className="panel-card reportes-panel">
   <PanelFiltrosReporte id={id} filtrosReporte={filtrosReporte}/>
   <label><input type="checkbox" checked={portada} onChange={e=>setPortada(e.target.checked)}/> Incluir portada institucional en PDF</label>
   <div className="reportes-barra"><label>Buscar en el reporte<input value={busqueda} onChange={e=>{setBusqueda(e.target.value);setPagina(1);}} placeholder="Proyecto, comunidad, estado…"/></label>
   <Boton variante="secundario" type="button" className="secondary-button" onClick={()=>setRevision(v=>v+1)}>Actualizar</Boton>
   {informe&&id!=='consolidado'&&<BotonExcel datos={{institucion:nombreInstitucional,titulo:informe.titulo,filtros:resumenFiltros,indicadores,columnas:informe.columnas,filas}}/>}
   <Boton variante="documental" type="button" className="secondary-button" disabled={!informe||!filas.length} onClick={()=>{if(informe){const archivo=exportar(informe,filas);registrar?.({tipo:'CSV',titulo:id==='consolidado'?'Índice de evidencias':informe.titulo,filtros:resumenFiltros,...archivo});}}}>{id==='consolidado'?'Exportar índice CSV':'Exportar CSV'}</Boton>
   {informe&&id!=='consolidado'&&<BotonDocumento portada={portada?{periodo,proyecto:filtros.Proyecto,
    resumen:id==='financiero'?<CifrasFinancierasPDF filas={filas} moneda={informe.moneda??''}/>:id==='proyectos'?<ResumenCartera resumen={cartera} moneda={informe.moneda??''}/>:<ResumenDocumento indicadores={indicadores} contexto=""/>,
    alcance:resumenFiltros==='Sin filtros'?'Todos los registros autorizados':resumenFiltros}:undefined}
    onVista={captura=>registrar?.({tipo:'Vista PDF',titulo:informe.titulo,filtros:resumenFiltros,captura})} titulo={informe.titulo} etiqueta="Vista previa del reporte / PDF" disabled={!filas.length||filas.length>200}>{id==='financiero'?<InformeFinancieroPDF filas={filas} moneda={informe.moneda??''} columnas={informe.columnas} filtros={resumenFiltros}/>:<>{!portada&&<ResumenDocumento indicadores={indicadores} contexto={resumenFiltros}/>}<h3>{id==='proyectos'?'Detalle de la cartera':'Detalle de registros'}</h3>{portada&&id==='proyectos'&&<p>Tipos de proyecto · {cartera.tipos} &nbsp; | &nbsp; Estados presentes · {cartera.estados}</p>}<TablaReporte registros={filas} columnas={informe.columnas} id={id} impresion/><p>Alcance: información disponible según los permisos y filtros aplicados.</p></>}</BotonDocumento>}</div>
   {error?<p role="alert">{error}</p>:!informe?<p role="status">Consultando reporte…</p>:<>
    <h2>{informe.titulo}</h2><p>{filas.length} registros coincidentes</p>{filas.length>200&&<p>Para imprimir, reducí los filtros a 200 registros o menos. La exportación conserva todos los resultados filtrados.</p>}{id==='consolidado'&&<InformeConsolidado portada={portada} key={token+':'+revision} token={token} avances={avances} institucion={nombreInstitucional} filtros={resumenFiltros}/>}
    {id==='financiero'&&<PanelFinanciero filas={filas} moneda={informe.moneda??''} indicadores={indicadores}/>}
    {id!=='consolidado'&&<><div className={id==='financiero'?'reportes-tabla finanzas-tabla':'reportes-tabla'}><TablaReporte registros={filas.slice((actual-1)*25,actual*25)} columnas={informe.columnas} id={id}/></div>
    {!filas.length&&<p>No hay registros para los filtros seleccionados.</p>}
    <div className="reportes-paginas"><Boton variante="secundario" type="button" className="secondary-button" disabled={actual===1} onClick={()=>setPagina(actual-1)}>Anterior</Boton><span>Página {actual} de {paginas}</span><Boton variante="secundario" type="button" className="secondary-button" disabled={actual===paginas} onClick={()=>setPagina(actual+1)}>Siguiente</Boton></div></>}
   </>}
  </article>}
 </section>;
}
