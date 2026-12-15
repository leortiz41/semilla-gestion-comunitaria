import {useEffect,useState} from 'react';
import {resumenNotificacionesAdmin,type EstadoNotificacion} from '../../../lib/api';
export default function WidgetNotificaciones({token,revision,alAbrir}:{token:string;revision:number;alAbrir:()=>void}){
 const [datos,setDatos]=useState<{estado:EstadoNotificacion;cantidad:number}[]|null>(null);
 const [error,setError]=useState(false);
 useEffect(()=>{let activo=true;setDatos(null);setError(false);
 resumenNotificacionesAdmin(token).then(r=>{if(activo)setDatos(r.resumen);}).catch(()=>{if(activo)setError(true);});
 return()=>{activo=false;};},[token,revision]);
 return <div className="dashboard-notificaciones-widget">
 <div className="dashboard-notificaciones-widget__totales">{(['PENDIENTE','ENVIADA','FALLIDA'] as const).map((e,i)=><div key={e}><span>{['Pendientes','Enviadas','Fallidas'][i]}</span><strong>{datos?datos.find(d=>d.estado===e)?.cantidad??0:'—'}</strong></div>)}</div>
 {error&&<small role="alert">No se pudo consultar el resumen.</small>}
 <small>Totales de la organización, sin filtros de proyecto.</small>
 <button type="button" className="secondary-button" onClick={alAbrir}>Ver centro de notificaciones →</button>
 </div>;
}
