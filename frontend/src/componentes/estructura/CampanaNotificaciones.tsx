import {useEffect,useRef,useState} from 'react';
import {obtenerBandejaInterna,leerNotificacionInterna,leerTodasNotificacionesInternas,type NotificacionInterna,type DestinoProyecto} from '../../lib/api';
export default function CampanaNotificaciones({token,alAbrirPagos,alAbrirProyectos}:{
 token:string;
 alAbrirPagos?:(solicitudId:string)=>void;
 alAbrirProyectos?:(destino:DestinoProyecto)=>void;
}){
 const [abierta,setAbierta]=useState(false);
 const [datos,setDatos]=useState<{notificaciones:NotificacionInterna[];noLeidas:number}|null>(null);
 const [error,setError]=useState('');
 const [ocupado,setOcupado]=useState(false);
 const [revision,setRevision]=useState(0);
 const raiz=useRef<HTMLDivElement>(null);
 const boton=useRef<HTMLButtonElement>(null);
 useEffect(()=>{
  let activo=true;let consultando=false;
  async function consultar(){
   if(consultando)return;
   consultando=true;
   try{const r=await obtenerBandejaInterna(token);if(activo){setDatos(r);setError('');}}
   catch{if(activo)setError('No se pudo consultar la bandeja.');}
   finally{consultando=false;}
  }
  void consultar();
  const timer=window.setInterval(()=>{if(document.visibilityState==='visible')void consultar();},30000);
  return()=>{activo=false;window.clearInterval(timer);};
 },[token,revision]);
 useEffect(()=>{
  if(!abierta)return;
  function fuera(e:PointerEvent){if(!raiz.current?.contains(e.target as Node))setAbierta(false);}
  function teclado(e:KeyboardEvent){if(e.key==='Escape'){setAbierta(false);boton.current?.focus();}}
  document.addEventListener('pointerdown',fuera);document.addEventListener('keydown',teclado);
  return()=>{document.removeEventListener('pointerdown',fuera);document.removeEventListener('keydown',teclado);};
 },[abierta]);
 async function marcar(id?:string){
  if(ocupado)return;
  setOcupado(true);setError('');
  try{if(id)await leerNotificacionInterna(token,id);else await leerTodasNotificacionesInternas(token);setRevision(x=>x+1);}
  catch{setError('No se pudo actualizar el estado de lectura.');}
  finally{setOcupado(false);}
 }
 return <div className="campana-notificaciones" ref={raiz}>
  <button ref={boton} className="campana-notificaciones__boton" type="button" aria-label={'Mis notificaciones'+(datos?', '+datos.noLeidas+' no leídas':'')} aria-expanded={abierta}
   onClick={()=>{setAbierta(x=>!x);setRevision(x=>x+1);}}>
   <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>
   {!!datos?.noLeidas&&<span className="campana-notificaciones__contador">{datos.noLeidas>99?'99+':datos.noLeidas}</span>}
  </button>
  {abierta&&<section className="campana-notificaciones__panel" aria-label="Mis notificaciones">
   <div className="campana-notificaciones__cabecera"><h2>Mis notificaciones</h2><button type="button" onClick={()=>{setAbierta(false);boton.current?.focus();}} aria-label="Cerrar notificaciones">×</button></div>
   <div className="campana-notificaciones__acciones"><button type="button" className="text-button" disabled={ocupado||!datos?.noLeidas} onClick={()=>void marcar()}>Marcar todas como leídas</button><button type="button" className="text-button" onClick={()=>setRevision(x=>x+1)}>Actualizar</button></div>
   {error&&<p role="alert">{error}</p>}
   {!datos&&!error&&<p role="status">Consultando notificaciones…</p>}
   {datos&&!datos.notificaciones.length&&<p role="status">No tienes notificaciones todavía.</p>}
   <div className="campana-notificaciones__lista">{datos?.notificaciones.map(n=>{
    const destino = alAbrirProyectos && n.destinoProyecto;
    const pago = alAbrirPagos && n.destinoPago;
    const accionPago = pago?.estado === 'SOLICITADA' && n.tipo === 'PAGO_SOLICITADO'
      ? 'Revisar solicitud' : 'Ver solicitud';
    return <article key={n.id} className={'campana-notificaciones__item'+(n.leidoEn?'':' no-leida')}>
    <strong>{n.titulo}</strong>
    {destino ? <>
      {destino.actividad && <p>Actividad: <b>{destino.actividad}</b></p>}
      <p>Proyecto: {destino.proyecto} · {destino.comunidad}</p>
    </> : pago ? <>
      <p><b>{pago.concepto}</b></p>
      <p>Proyecto: {pago.proyecto}</p>
      {n.tipo==='PAGO_SOLICITADO' && pago.estado!=='SOLICITADA' && <p>Estado actual: {pago.estado}</p>}
    </> : <p>{n.destinoProyecto !== undefined || n.destinoPago !== undefined
      ? 'El detalle de este aviso ya no está disponible.' : n.mensaje}</p>}
    <small>{new Date(n.creadoEn).toLocaleString('es-HN')}</small>
    <div className="campana-notificaciones__acciones">
     {!n.leidoEn&&<button type="button" className="text-button" disabled={ocupado} onClick={()=>void marcar(n.id)}>Marcar como leída</button>}
     {alAbrirPagos && pago && <button type="button" className="text-button"
       aria-label={`${accionPago} de ${pago.concepto}, ${pago.proyecto}`}
       onClick={()=>{setAbierta(false);alAbrirPagos(pago.solicitudId);}}>{accionPago} →</button>}
     {alAbrirProyectos && destino && <button type="button" className="text-button"
       aria-label={`Ver proyecto ${destino.proyecto}, ${destino.comunidad}${destino.actividad ? ', actividad ' + destino.actividad : ''}`}
       onClick={()=>{setAbierta(false);alAbrirProyectos(destino);}}>Ver proyecto →</button>}
    </div>
   </article>;
   })}</div>
   <small>Se muestran las últimas 30 notificaciones.</small>
  </section>}
 </div>;
}
