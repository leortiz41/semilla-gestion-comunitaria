import TarjetaIndicador from '../../../shared/componentes/tarjeta-indicador/TarjetaIndicador';
import {ClipboardList,Clock3,BadgeCheck} from 'lucide-react';
import ModalFinanciero from './ModalFinanciero';
import BotonAccion from './BotonAccion';
import {useState} from 'react';
import {useHistorialPagos} from '../hooks/useHistorialPagos';
import {dinero,fechaSolicitud} from '../utilidades/formatoFinanciero';
import EvidenciasDesembolso from './EvidenciasDesembolso';
export default function HistorialPagos({token}:{token:string}){
 const h=useHistorialPagos(token),[documentos,setDocumentos]=useState<string|null>(null);
 const r=h.resultado;
 return <section className="pagos-historial"><h2>Historial de pagos</h2><p>Consulta todos los movimientos de la organización. Los filtros se aplican en el servidor.</p>
 <div className="pagos-indicadores"><TarjetaIndicador etiqueta="Movimientos filtrados" valor={r?.total??'—'} tono="azul" icono={<ClipboardList size={19}/>} /><TarjetaIndicador etiqueta="Registrado sin confirmar" valor={r?dinero(r.registrado):'—'} tono="naranja" icono={<Clock3 size={19}/>} /><TarjetaIndicador etiqueta="Confirmado" valor={r?dinero(r.confirmado):'—'} tono="verde" icono={<BadgeCheck size={19}/>} /></div>
 <div className="pagos-historial__filtros"><label>Proyecto<input type="search" maxLength={180} value={h.busqueda} onChange={e=>{setDocumentos(null);h.cambiarBusqueda(e.target.value)}}/></label><label>Estado<select value={h.estado} onChange={e=>{setDocumentos(null);h.cambiarEstado(e.target.value)}}><option value="">Todos</option>{['REGISTRADO','CONFIRMADO','ANULADO'].map(e=><option key={e}>{e}</option>)}</select></label><label>Desde (fecha de registro)<input type="date" value={h.desde} onChange={e=>{setDocumentos(null);h.cambiarDesde(e.target.value)}}/></label><label>Hasta (fecha de registro)<input type="date" value={h.hasta} onChange={e=>{setDocumentos(null);h.cambiarHasta(e.target.value)}}/></label><button type="button" onClick={()=>{setDocumentos(null);h.limpiar()}}>Limpiar filtros</button><button type="button" onClick={h.recargar}>Actualizar</button></div>
 {h.fechasInvalidas&&<p role="alert">La fecha inicial no puede ser posterior a la final.</p>}
 {h.error&&<p role="alert" className="pagos-error">{h.error}</p>}{h.cargando&&<p role="status">Consultando movimientos…</p>}
 {r&&<><div className="pagos-historial__tabla"><table><thead><tr><th>Fecha registrada</th><th>Proyecto</th><th>Monto</th><th>Estado</th><th>Método</th><th>Fecha de entrega</th><th>Receptor</th><th>Documentos</th></tr></thead><tbody>{r.pagos.map(p=><tr key={p.id}><td>{fechaSolicitud(p.fecha)}</td><td>{p.proyecto}</td><td>{dinero(p.monto)}</td><td>{p.estado}{p.autoconfirmado&&<small> · Autoconfirmado</small>}</td><td>{p.metodo||'—'}</td><td>{p.fechaEntrega?fechaSolicitud(p.fechaEntrega):'—'}</td><td>{p.receptor||'—'}</td><td><BotonAccion accion="documentos" etiqueta="Documentos" onClick={()=>setDocumentos(p.id)}/></td></tr>)}</tbody></table></div>{!r.pagos.length&&<p>No hay pagos para estos filtros.</p>}
 <div className="pagos-flujo__acciones"><button type="button" disabled={h.pagina<=1} onClick={()=>{setDocumentos(null);h.setPagina(h.pagina-1)}}>Anterior</button><span>Página {r.pagina} de {r.paginas}</span><button type="button" disabled={h.pagina>=r.paginas} onClick={()=>{setDocumentos(null);h.setPagina(h.pagina+1)}}>Siguiente</button></div>
 {documentos&&r.pagos.some(p=>p.id===documentos)&&<ModalFinanciero titulo="Documentos del pago" onCerrar={()=>setDocumentos(null)}><EvidenciasDesembolso key={documentos} token={token} pagoId={documentos} pago={r.pagos.find(p=>p.id===documentos)} editable={false} onCerrar={()=>setDocumentos(null)}/></ModalFinanciero>}</>}
 </section>;
}
