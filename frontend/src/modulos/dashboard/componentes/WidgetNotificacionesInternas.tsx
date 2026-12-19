import {useEffect,useState} from 'react';
import {useNotificacionesInternas} from '../../../contextos/NotificacionesProvider';
import {obtenerIndicadoresNotificaciones,type IndicadoresNotificaciones,type PeriodoNotificaciones} from '../../../lib/api';

const categorias=[['proyectos','Proyectos'],['actividades','Actividades'],['pagos','Pagos'],['vencimientos','Vencimientos'],['otros','Otros']] as const;
export default function WidgetNotificacionesInternas({token,revision}:{token:string|null;revision:number}){
 const {datos:bandeja}=useNotificacionesInternas();
 const [dias,setDias]=useState<PeriodoNotificaciones>(30);
 const [resultado,setResultado]=useState<{token:string;datos:IndicadoresNotificaciones}|null>(null);
 const [error,setError]=useState('');
 useEffect(()=>{
  let vigente=true;
  setError('');
  if(!token){setResultado(null);return;}
  obtenerIndicadoresNotificaciones(token,dias).then(datos=>{if(vigente)setResultado({token,datos});},()=>{if(vigente){setResultado(null);setError('No se pudieron consultar los indicadores.');}});
  return()=>{vigente=false;};
 },[token,dias,revision,bandeja]);
 const datos=resultado?.token===token&&resultado?.datos.dias===dias?resultado.datos:null;
 const porcentaje=datos?.total?Math.round(datos.leidas*100/datos.total):0;
 return <div className="dashboard-notificaciones-widget dashboard-notificaciones-widget--resumen dashboard-notificaciones-widget--indicadores" aria-label="Indicadores de notificaciones personales">
  <label className="dashboard-notificaciones-widget__periodo">Período
   <select value={dias} onChange={e=>setDias(Number(e.target.value) as PeriodoNotificaciones)}>
    <option value={7}>Últimos 7 días</option><option value={30}>Últimos 30 días</option><option value={90}>Últimos 90 días</option>
   </select>
  </label>
  <div className="dashboard-notificaciones-widget__totales">
   <div><span>Total</span><strong>{datos?.total??'—'}</strong></div>
   <div><span>Leídas</span><strong className="indicador-leidas">{datos?.leidas??'—'}</strong></div>
   <div><span>Sin leer</span><strong className="indicador-pendientes">{datos?.pendientes??'—'}</strong></div>
  </div>
  {datos&&datos.total>0&&<>
   <div className="dashboard-notificaciones-widget__barra" role="img" aria-label={porcentaje+'% de avisos leídos'}>
    <span style={{width:porcentaje+'%'}}/><span style={{width:(100-porcentaje)+'%'}}/>
   </div>
   <small>{porcentaje}% de avisos leídos</small>
   <div className="dashboard-notificaciones-widget__categorias">{categorias.filter(([clave])=>clave!=='otros'||datos.categorias.otros>0).map(([clave,nombre])=><div key={clave}>
    <span>{nombre}</span><strong>{datos.categorias[clave]}</strong>
    <div className="dashboard-notificaciones-widget__categoria-barra"><span style={{width:(datos.categorias[clave]*100/datos.total)+'%'}}/></div>
   </div>)}</div>
  </>}
  {error&&<small role="alert">{error}</small>}
  {!datos&&!error&&<small role="status">{token?'Consultando indicadores…':'Sin sesión activa.'}</small>}
  {datos&&datos.total===0&&<small>No hay avisos en este período.</small>}
 </div>;
}
