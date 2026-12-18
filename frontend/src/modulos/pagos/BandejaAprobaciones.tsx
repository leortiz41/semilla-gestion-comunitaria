import Boton from '../../shared/componentes/boton/Boton';
import TarjetaIndicador from '../../shared/componentes/tarjeta-indicador/TarjetaIndicador';
import {Wallet,ClipboardList,BadgeCheck,Calculator} from 'lucide-react';
import DetalleSolicitud from './componentes/DetalleSolicitud';
import ModalFinanciero from './componentes/ModalFinanciero';
import BotonAccion from './componentes/BotonAccion';
import {useState} from 'react';
import type {Solicitud} from './tipos/pagos.types';
import {useAprobaciones,type Vista} from './hooks/useAprobaciones';
import {dinero,fechaSolicitud} from './utilidades/formatoFinanciero';
import TablaFinanciera from './componentes/TablaFinanciera';
export default function BandejaAprobaciones({token,puedeGestionar,onActualizar,solicitudAviso,onCerrarAviso}:{
 token:string;puedeGestionar:boolean;onActualizar:()=>void;
 solicitudAviso?:Solicitud;onCerrarAviso:()=>void;
}){
 const {vista,setVista,motivos,setMotivos,error,errorRevision,limpiarErrorRevision,mensaje,cargando,procesando,conteos,visibles,revisar}=useAprobaciones(token,()=>{
   cerrarDetalle();
   onActualizar();
 });
 const [seleccion,setSeleccion]=useState<string|null>(null);
 const s=solicitudAviso ?? visibles.find(x=>x.id===seleccion);
 function cerrarDetalle(){
   limpiarErrorRevision();
   setSeleccion(null);
   if(solicitudAviso)onCerrarAviso();
 }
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
 {s&&<ModalFinanciero titulo={vista==='pendientes'?'Revisar solicitud':'Detalle de solicitud'} ocupado={procesando!==null} onCerrar={cerrarDetalle}><section className="pagos-tabla-detalle">{errorRevision?.id===s.id&&s.estado==='SOLICITADA'&&<p role="alert" className="pagos-error">{errorRevision.mensaje}</p>}
    <DetalleSolicitud solicitud={s}/>
    {s.estado==='SOLICITADA'&&<div className="pagos-indicadores">
     <TarjetaIndicador etiqueta="Presupuesto asignado" valor={dinero(s.presupuesto)} tono="azul" icono={<Wallet size={19}/>} />
     <TarjetaIndicador etiqueta="Comprometido" valor={dinero(s.comprometido)} tono="marron" icono={<ClipboardList size={19}/>} />
     <TarjetaIndicador etiqueta="Disponible" valor={dinero(s.presupuesto-s.comprometido)} tono="verde" icono={<BadgeCheck size={19}/>} />
     <TarjetaIndicador etiqueta="Saldo después de aprobar" valor={dinero(s.presupuesto-s.comprometido-s.monto)} tono="naranja" icono={<Calculator size={19}/>} />
    </div>}
    {puedeGestionar&&s.estado==='SOLICITADA'&&vista==='pendientes'&&<div className="pagos-bandeja__revision">
     <label htmlFor={`pagos-motivo-${s.id}`}>Observaciones o motivo del rechazo
      <textarea id={`pagos-motivo-${s.id}`} maxLength={2000} rows={2}
       value={motivos[s.id]||''}
       onChange={e=>setMotivos(actual=>({...actual,[s.id]:e.target.value}))}/>
     </label>
     <div className="pagos-bandeja__acciones">
      <Boton variante="primario" type="button" disabled={procesando!==null||!s.solicitanteId||!Number.isFinite(s.presupuesto)||Math.round(s.presupuesto*100)<=0||Math.round(s.comprometido*100)+Math.round(s.monto*100)>Math.round(s.presupuesto*100)}
       title={!s.solicitanteId?'No se puede aprobar una solicitud sin solicitante registrado.':undefined}
       onClick={()=>void revisar(s,'APROBADA')}>Aprobar</Boton>
      <Boton variante="destructivo" type="button" disabled={procesando!==null||!motivos[s.id]?.trim()||!s.solicitanteId}
       onClick={()=>void revisar(s,'RECHAZADA')}>Rechazar con motivo</Boton>
     </div>
     <small>Un ADMINISTRADOR puede revisar su propia solicitud. COORDINADOR necesita un revisor distinto. La aprobación siempre verifica permisos y presupuesto.</small>
    </div>}

 </section></ModalFinanciero>}
 </section>;
}
