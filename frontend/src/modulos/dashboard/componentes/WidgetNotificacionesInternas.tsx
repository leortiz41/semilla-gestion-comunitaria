import {useNotificacionesInternas} from '../../notificaciones/NotificacionesProvider';

export default function WidgetNotificacionesInternas(){
 const {datos,error}=useNotificacionesInternas();
 const recientes=datos?.notificaciones.length??0;
 const leidas=datos?.notificaciones.filter(n=>Boolean(n.leidoEn)).length??0;
 const pendientes=recientes-leidas;
 const porcentaje=recientes?Math.round(leidas*100/recientes):0;
 return <div className="dashboard-notificaciones-widget dashboard-notificaciones-widget--resumen" aria-label="Indicadores de notificaciones personales">
  <div className="dashboard-notificaciones-widget__totales">
   <div><span>Recientes</span><strong>{datos?recientes:'—'}</strong></div>
   <div><span>Leídas</span><strong className="indicador-leidas">{datos?leidas:'—'}</strong></div>
   <div><span>Sin leer</span><strong className="indicador-pendientes">{datos?pendientes:'—'}</strong></div>
  </div>
  {datos&&recientes>0&&<>
   <div className="dashboard-notificaciones-widget__barra" role="img" aria-label={porcentaje+'% de avisos recientes leídos'}>
    <span style={{width:porcentaje+'%'}}/><span style={{width:(100-porcentaje)+'%'}}/>
   </div>
   <small>{porcentaje}% de avisos recientes leídos</small>
  </>}
  {error&&<small role="alert">{error}</small>}
  {!datos&&!error&&<small role="status">Consultando indicadores…</small>}
  {datos&&recientes===0&&<small>No hay avisos recientes.</small>}
  <small>Últimos 30 avisos · {datos?datos.noLeidas:'—'} sin leer en toda la bandeja.</small>
 </div>;
}
