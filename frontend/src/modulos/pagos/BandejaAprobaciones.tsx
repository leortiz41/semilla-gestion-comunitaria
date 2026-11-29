import {useAprobaciones,type Vista} from './hooks/useAprobaciones';
import {dinero,fechaSolicitud} from './utilidades/formatoFinanciero';
export default function BandejaAprobaciones({token,puedeGestionar,onActualizar}:{
 token:string;puedeGestionar:boolean;onActualizar:()=>void;
}){
 const {vista,setVista,motivos,setMotivos,error,mensaje,busqueda,setBusqueda,cargando,procesando,conteos,visibles,revisar}=useAprobaciones(token,onActualizar);
 return <section className="pagos-bandeja" aria-label="Bandeja de aprobaciones de pagos">
  <header>
   <h2>Bandeja de aprobaciones</h2>
   <p>Revisá solicitudes por proyecto, consultá quién las presentó y autorizá o rechazá según el presupuesto disponible.</p>
  </header>
  <div className="pagos-bandeja__tabs" role="group" aria-label="Filtrar solicitudes por estado">
   {([
    ['pendientes','Pendientes'],['aprobadas','Aprobadas'],['rechazadas','Rechazadas'],['historial','Historial']
   ] as [Vista,string][]).map(([clave,nombre])=>
    <button type="button" key={clave} aria-pressed={vista===clave} onClick={()=>setVista(clave)}>
     {nombre} ({conteos[clave]})
    </button>
   )}
  </div>
  <label htmlFor="pagos-bandeja-buscar">Buscar por proyecto, concepto o solicitante
   <input id="pagos-bandeja-buscar" type="search" value={busqueda}
    placeholder="Ej. Construcción de vivienda"
    onChange={e=>setBusqueda(e.target.value)}/>
  </label>
  {error&&<p role="alert" className="pagos-error">{error}</p>}
  {mensaje&&<p role="status" className="pagos-aviso">{mensaje}</p>}
  {cargando&&<p role="status">Consultando solicitudes…</p>}
  {!cargando&&!visibles.length&&<p>No hay solicitudes para esta vista.</p>}
  <div className="pagos-listado">
   {visibles.map(s=><article key={s.id} className="pagos-bandeja__solicitud">
    <div className="pagos-bandeja__cabecera">
     <strong>{s.concepto}</strong><span>{s.estado}</span>
    </div>
    <p><strong>Proyecto:</strong> {s.proyecto}</p>
    <p><strong>Beneficiario:</strong> {s.proveedor||s.contratado||'Sin identificar'}</p>
    <p><strong>Importe solicitado:</strong> {dinero(s.monto)}</p>
    <p><strong>Solicitante:</strong> {s.solicitante||'No registrado'}</p>
    <p><strong>Fecha de solicitud:</strong> {fechaSolicitud(s.fecha)}</p>
    {s.revisor&&<p><strong>Revisó:</strong> {s.revisor}</p>}
    {s.revisadoEn&&<p><strong>Fecha de revisión:</strong> {new Date(s.revisadoEn).toLocaleString('es-HN')}</p>}
    {s.motivoRevision&&<p><strong>Motivo:</strong> {s.motivoRevision}</p>}
    {s.estado==='SOLICITADA'&&<div className="pagos-indicadores">
     <article><span>Presupuesto asignado</span><strong>{dinero(s.presupuesto)}</strong></article>
     <article><span>Comprometido</span><strong>{dinero(s.comprometido)}</strong></article>
     <article><span>Disponible</span><strong>{dinero(s.presupuesto-s.comprometido)}</strong></article>
     <article><span>Saldo después de aprobar</span><strong>{dinero(s.presupuesto-s.comprometido-s.monto)}</strong></article>
    </div>}
    {puedeGestionar&&vista==='pendientes'&&<div className="pagos-bandeja__revision">
     <label htmlFor={`pagos-motivo-${s.id}`}>Observaciones o motivo del rechazo
      <textarea id={`pagos-motivo-${s.id}`} maxLength={2000} rows={2}
       value={motivos[s.id]||''}
       onChange={e=>setMotivos(actual=>({...actual,[s.id]:e.target.value}))}/>
     </label>
     <div className="pagos-bandeja__acciones">
      <button type="button" disabled={procesando!==null||!s.solicitanteId||!Number.isFinite(s.presupuesto)||Math.round(s.presupuesto*100)<=0||Math.round(s.comprometido*100)+Math.round(s.monto*100)>Math.round(s.presupuesto*100)}
       title={!s.solicitanteId?'No se puede aprobar una solicitud sin solicitante registrado.':undefined}
       onClick={()=>void revisar(s,'APROBADA')}>Aprobar</button>
      <button type="button" disabled={procesando!==null||!motivos[s.id]?.trim()||!s.solicitanteId}
       onClick={()=>void revisar(s,'RECHAZADA')}>Rechazar con motivo</button>
     </div>
     <small>Un ADMINISTRADOR puede revisar su propia solicitud. COORDINADOR necesita un revisor distinto. La aprobación siempre verifica permisos y presupuesto.</small>
    </div>}
   </article>)}
  </div>
 </section>;
}
