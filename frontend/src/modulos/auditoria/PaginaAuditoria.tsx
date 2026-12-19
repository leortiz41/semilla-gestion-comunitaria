import Boton from '../../shared/componentes/boton/Boton';
import TarjetaIndicador from '../../shared/componentes/tarjeta-indicador/TarjetaIndicador';
import {ClipboardList,CalendarDays,Clock3,Users} from 'lucide-react';
import {useState} from 'react';
import '../../estilos/modulos/paginaModuloBase.css';
import './auditoria.css';
import {useAuditoria} from './useAuditoria';
import {exportar,type EventoAuditoria} from './auditoria.api';
const fecha=(v:string)=>new Date(v).toLocaleString('es-HN',{timeZone:'America/Tegucigalpa'});
const etiqueta=(v:string)=>v.replaceAll('_',' ');
export default function PaginaAuditoria({token}:{token?:string}){
 const a=useAuditoria(token);
 const [detalle,setDetalle]=useState<EventoAuditoria|null>(null),[errorExportar,setErrorExportar]=useState(''),[exportando,setExportando]=useState(false);
 const cambiar=(k:keyof typeof a.filtros,v:string)=>a.setFiltros(f=>({...f,[k]:v}));
 async function descargar(){if(!token||exportando)return;setExportando(true);setErrorExportar('');try{const blob=await exportar(token,a.aplicados);const url=URL.createObjectURL(blob);const enlace=document.createElement('a');enlace.href=url;enlace.download='auditoria-semilla.csv';enlace.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){setErrorExportar(e instanceof Error?e.message:'No se pudo exportar.');}finally{setExportando(false);}}
 const paginas=Math.max(1,Math.ceil((a.eventos?.total||0)/(a.eventos?.tamano||25)));
 return <section className="pagina-modulo auditoria" aria-labelledby="titulo-auditoria">
 <header className="pagina-modulo__encabezado"><p className="pagina-modulo__etiqueta">Trazabilidad del sistema</p><h1 id="titulo-auditoria" className="pagina-modulo__titulo">Auditoría</h1><p className="pagina-modulo__descripcion">Consulta las operaciones de tu organización y sus cambios registrados.</p></header>
 <div className="auditoria-kpis"><TarjetaIndicador etiqueta="Eventos totales" valor={a.resumen?.totales.total??'—'} tono="azul" icono={<ClipboardList size={19}/>} /><TarjetaIndicador etiqueta="Hoy" valor={a.resumen?.totales.hoy??'—'} tono="verde" icono={<CalendarDays size={19}/>} /><TarjetaIndicador etiqueta="Últimos 7 días" valor={a.resumen?.totales.semana??'—'} tono="naranja" icono={<Clock3 size={19}/>} /><TarjetaIndicador etiqueta="Usuarios con actividad" valor={a.resumen?.totales.actores??'—'} tono="marron" icono={<Users size={19}/>} /></div>
 <form className="auditoria-panel" onSubmit={e=>{e.preventDefault();setDetalle(null);a.aplicar()}}><h2>Filtros de auditoría</h2><div className="auditoria-filtros">
 <label>Desde<input type="date" value={a.filtros.desde} onChange={e=>cambiar('desde',e.target.value)}/></label><label>Hasta<input type="date" value={a.filtros.hasta} onChange={e=>cambiar('hasta',e.target.value)}/></label>
 <label>Usuario<select value={a.filtros.usuario} onChange={e=>cambiar('usuario',e.target.value)}><option value="">Todos</option>{a.resumen?.usuarios.map(u=><option key={u.id} value={u.id}>{u.email}</option>)}</select></label>
 <label>Acción<select value={a.filtros.accion} onChange={e=>cambiar('accion',e.target.value)}><option value="">Todas</option>{a.resumen?.acciones.map(v=><option key={v.accion} value={v.accion}>{etiqueta(v.accion)}</option>)}</select></label>
 <label>Entidad<select value={a.filtros.entidad} onChange={e=>cambiar('entidad',e.target.value)}><option value="">Todas</option>{a.resumen?.entidades.map(v=><option key={v.entidad} value={v.entidad}>{etiqueta(v.entidad)}</option>)}</select></label>
 </div><div className="auditoria-acciones"><Boton variante="primario" type="submit">Aplicar filtros</Boton><Boton variante="secundario" type="button" onClick={()=>{setDetalle(null);a.limpiar()}}>Limpiar</Boton><Boton variante="secundario" type="button" onClick={()=>{setDetalle(null);a.actualizar()}}>Actualizar</Boton><Boton variante="documental" type="button" disabled={exportando||!token} onClick={()=>void descargar()}>{exportando?'Exportando…':'Exportar CSV'}</Boton></div><small>La exportación incluye hasta 5,000 eventos de los filtros aplicados.</small></form>
 {(a.error||errorExportar)&&<p role="alert" className="auditoria-error">{a.error||errorExportar}</p>}
 <section className="auditoria-panel"><h2>Eventos registrados</h2>{a.cargando?<p role="status">Consultando auditoría…</p>:a.eventos&&<><p>{a.eventos.total} eventos encontrados</p><div className="auditoria-tabla"><table><thead><tr><th>Fecha y hora (HN)</th><th>Usuario</th><th>Acción</th><th>Entidad</th><th>Detalle</th></tr></thead><tbody>{a.eventos.eventos.map(e=><tr key={e.id}><td>{fecha(e.fecha)}</td><td>{e.usuario}</td><td><span className="auditoria-etiqueta">{etiqueta(e.accion)}</span></td><td>{etiqueta(e.entidad)}</td><td><Boton variante="informativo" type="button" onClick={()=>setDetalle(e)}>Ver</Boton></td></tr>)}</tbody></table></div>{!a.eventos.eventos.length&&<p>No hay eventos para estos filtros.</p>}<div className="auditoria-acciones"><Boton variante="secundario" type="button" disabled={a.pagina<=1} onClick={()=>{setDetalle(null);a.setPagina(p=>p-1)}}>Anterior</Boton><span>Página {a.pagina} de {paginas}</span><Boton variante="secundario" type="button" disabled={a.pagina>=paginas} onClick={()=>{setDetalle(null);a.setPagina(p=>p+1)}}>Siguiente</Boton></div></>}</section>
 {detalle&&<section className="auditoria-panel" aria-label="Detalle del evento"><div className="auditoria-acciones"><h2>{etiqueta(detalle.accion)}</h2><Boton variante="secundario" type="button" onClick={()=>setDetalle(null)}>Cerrar detalle</Boton></div><p>{fecha(detalle.fecha)} · {detalle.usuario}</p><p>Entidad: {detalle.entidad} · {detalle.entidadId||'Sin ID'}</p><div className="auditoria-detalle"><div><h3>Valores anteriores</h3><pre>{JSON.stringify(detalle.antes??null,null,2)}</pre></div><div><h3>Valores nuevos</h3><pre>{JSON.stringify(detalle.despues??null,null,2)}</pre></div></div></section>}
 </section>;
}
