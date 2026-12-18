import {useNotificacionesInternas} from '../../notificaciones/NotificacionesProvider';
import type {DestinoProyecto} from '../../../lib/api';
export default function WidgetNotificacionesInternas({alAbrirPagos,alAbrirProyectos}:{alAbrirPagos?:(id:string)=>void;alAbrirProyectos?:(destino:DestinoProyecto)=>void}){
 const {datos,error,ocupado,actualizar,marcar}=useNotificacionesInternas();
 return <section aria-label="Avisos personales">
 <strong>{datos?.noLeidas??'—'} sin leer</strong>
 <div><button type="button" onClick={actualizar}>Actualizar</button> <button type="button" disabled={ocupado||!datos?.noLeidas} onClick={()=>void marcar()}>Marcar todas como leídas</button></div>
 {error&&<p role="alert">{error}</p>}
 {!datos&&!error&&<p role="status">Consultando notificaciones…</p>}
 {datos&&!datos.notificaciones.length&&<p>No tienes notificaciones todavía.</p>}
 <div style={{maxHeight:190,overflowY:'auto'}}>{datos?.notificaciones.map(n=><article key={n.id} className={'campana-notificaciones__item'+(n.leidoEn?'':' no-leida')}>
 <strong>{n.titulo}</strong><p>{n.mensaje}</p><small>{new Date(n.creadoEn).toLocaleString('es-HN')}</small>
 <div>{!n.leidoEn&&<button type="button" disabled={ocupado} onClick={()=>void marcar(n.id)}>Marcar como leída</button>}
 {n.destinoPago&&alAbrirPagos&&<button type="button" onClick={()=>alAbrirPagos(n.destinoPago!.solicitudId)}>Ver solicitud →</button>}
 {n.destinoProyecto&&alAbrirProyectos&&<button type="button" onClick={()=>alAbrirProyectos(n.destinoProyecto!)}>Ver proyecto →</button>}</div>
 </article>)}</div></section>;
}
