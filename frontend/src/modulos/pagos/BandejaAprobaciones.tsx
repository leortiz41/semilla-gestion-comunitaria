import ModalFinanciero from './componentes/ModalFinanciero';
import BotonAccion from './componentes/BotonAccion';
import {useState} from 'react';
import type {Solicitud} from './tipos/pagos.types';
import {useAprobaciones,type Vista} from './hooks/useAprobaciones';
import {dinero,fechaSolicitud} from './utilidades/formatoFinanciero';
import TablaFinanciera from './componentes/TablaFinanciera';
export default function BandejaAprobaciones({token,puedeGestionar,onActualizar}:{token:string;puedeGestionar:boolean;onActualizar:()=>void}){
 const {vista,setVista,motivos,setMotivos,error,errorRevision,limpiarErrorRevision,mensaje,cargando,procesando,conteos,visibles,revisar}=useAprobaciones(token,onActualizar);
 const [seleccion,setSeleccion]=useState<string|null>(null);
 const s=visibles.find(x=>x.id===seleccion);
 return <section className="pagos-bandeja" aria-label="Bandeja de aprobaciones de pagos">
 <header><h2>Bandeja de aprobaciones</h2><p>Consulta y revisa las solicitudes de pago de la organización.</p></header>
 <div className="pagos-bandeja__tabs" role="group" aria-label="Filtrar solicitudes por estado">
 {([['pendientes','Pendientes'],['aprobadas','Aprobadas'],['rechazadas','Rechazadas'],['historial','Historial']] as [Vista,string][]).map(([clave,nombre])=><button type="button" key={clave} disabled={procesando!==null} aria-pressed={vista===clave} onClick={()=>{limpiarErrorRevision();setSeleccion(null);setVista(clave)}}>{nombre} ({conteos[clave]})</button>)}
 </div>
 {error&&<p role="alert" className="pagos-error">{error}</p>}{mensaje&&<p role="status" className="pagos-aviso">{mensaje}</p>}{cargando&&<p role="status">Consultando solicitudes…</p>}
 <TablaFinanciera<Solicitud> key={vista} titulo={vista==='pendientes'?'Solicitudes pendientes':vista==='aprobadas'?'Solicitudes aprobadas':vista==='rechazadas'?'Solicitudes rechazadas':'Historial de solicitudes'} filas={visibles} textoBusqueda={x=>[x.concepto,x.proyecto,x.proveedor,x.contratado,x.solicitante,x.revisor,x.motivoRevision].join(' ')} fecha={x=>x.fecha} proyecto={x=>x.proyecto} estado={vista==='historial'?x=>x.estado:undefined} columnas={[
 {titulo:'Solicitud / Proyecto',celda:x=><><strong>{x.concepto}</strong><small>{x.proyecto}</small></>},
 {titulo:'Beneficiario',celda:x=>x.proveedor||x.contratado||'—'},
 {titulo:'Fecha',celda:x=>fechaSolicitud(x.fecha)},
 {titulo:'Importe',moneda:true,celda:x=>dinero(x.monto)},
 {titulo:'Estado',celda:x=><span className="pagos-tabla-estado" data-estado={x.estado}>{x.estado}</span>},
 {titulo:'Solicitante',celda:x=>x.solicitante||'—'},
 {titulo:'Acciones',celda:x=><BotonAccion accion={vista==='pendientes'&&puedeGestionar?'revisar':'detalle'} etiqueta={vista==='pendientes'&&puedeGestionar?'Revisar':'Ver detalle'} disabled={procesando!==null} onClick={()=>{limpiarErrorRevision();setSeleccion(x.id);}}/>}
 ]}/>
 {s&&<ModalFinanciero titulo={vista==='pendientes'?'Revisar solicitud':'Detalle de solicitud'} ocupado={procesando!==null} onCerrar={()=>{limpiarErrorRevision();setSeleccion(null);}}><section className="pagos-tabla-detalle">{errorRevision?.id===s.id&&s.estado==='SOLICITADA'&&<p role="alert" className="pagos-error">{errorRevision.mensaje}</p>}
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
    {puedeGestionar&&s.estado==='SOLICITADA'&&vista==='pendientes'&&<div className="pagos-bandeja__revision">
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

 </section></ModalFinanciero>}
 </section>;
}
