import {useEffect,useState} from 'react';
import {resumenNotificacionesAdmin,historialNotificacionesAdmin,type EstadoNotificacion,type RegistroNotificacion} from '../../lib/api';
const estados:EstadoNotificacion[]=['PENDIENTE','PROCESANDO','ENVIADA','FALLIDA','CANCELADA'];
const nombres:Record<EstadoNotificacion,string>={PENDIENTE:'Pendientes',PROCESANDO:'Procesando',ENVIADA:'Enviadas',FALLIDA:'Fallidas',CANCELADA:'Canceladas'};
const fecha=(valor:string|null)=>valor?new Date(valor).toLocaleString('es-HN'):'—';
export default function PanelNotificaciones({token}:{token:string}){
 const [resumen,setResumen]=useState<{estado:EstadoNotificacion;cantidad:number}[]>([]);
 const [registros,setRegistros]=useState<RegistroNotificacion[]>([]);
 const [estado,setEstado]=useState<EstadoNotificacion|''>('');
 const [pagina,setPagina]=useState(1);
 const [hayMas,setHayMas]=useState(false);
 const [revision,setRevision]=useState(0);
 const [cargando,setCargando]=useState(true);
 const [error,setError]=useState('');
 useEffect(()=>{
  let activo=true;setCargando(true);setError('');setRegistros([]);setHayMas(false);
  Promise.all([resumenNotificacionesAdmin(token),historialNotificacionesAdmin(token,estado,pagina)])
   .then(([r,h])=>{if(activo){setResumen(r.resumen);setRegistros(h.notificaciones);setHayMas(h.hayMas);}})
   .catch(()=>{if(activo){setResumen([]);setError('No fue posible consultar las notificaciones. Verifica tu acceso y vuelve a intentar.');}})
   .finally(()=>{if(activo)setCargando(false);});
  return()=>{activo=false;};
 },[token,estado,pagina,revision]);
 return <div className="config-institucional__panel centro-notificaciones">
  <h2>Centro de notificaciones</h2>
  <p>Supervisa el estado de las comunicaciones de tu organización. Enviada significa aceptada por el proveedor, no necesariamente leída.</p>
  {error&&<p role="alert" className="config-institucional__error">{error}</p>}
  <div className="centro-notificaciones__indicadores">
   {estados.map(e=><button type="button" key={e} aria-pressed={estado===e} onClick={()=>{setEstado(estado===e?'':e);setPagina(1);}}>
    <span>{nombres[e]}</span><strong>{cargando||error?'—':resumen.find(r=>r.estado===e)?.cantidad??0}</strong>
   </button>)}
  </div>
  <div className="centro-notificaciones__filtros">
   <label>Estado<select value={estado} onChange={e=>{setEstado(e.target.value as EstadoNotificacion|'');setPagina(1);}}>
    <option value="">Todos los estados</option>{estados.map(e=><option key={e} value={e}>{nombres[e]}</option>)}
   </select></label>
   <button type="button" className="secondary-button" disabled={cargando} onClick={()=>setRevision(x=>x+1)}>Actualizar</button>
  </div>
  {cargando?<p role="status">Cargando comunicaciones…</p>:!error&&(!registros.length?<p role="status">No hay notificaciones registradas para este filtro.</p>:
   <div className="centro-notificaciones__tabla"><table><thead><tr><th>Evento</th><th>Canal</th><th>Estado</th><th>Intentos</th><th>Creación</th><th>Envío</th><th>Error</th></tr></thead>
   <tbody>{registros.map(r=><tr key={r.id}><td>{r.tipo.replaceAll('_',' ')}</td><td>{r.canal}</td><td><span className={'centro-notificaciones__estado estado-'+r.estado.toLowerCase()}>{r.estado}</span></td><td>{r.intentos}</td><td>{fecha(r.creadoEn)}</td><td>{fecha(r.enviadoEn)}</td><td>{r.ultimoError||'—'}</td></tr>)}</tbody></table></div>)}
  <div className="centro-notificaciones__filtros">
   <button type="button" disabled={cargando||pagina===1} onClick={()=>setPagina(p=>p-1)}>Anterior</button>
   <span>Página {pagina}</span>
   <button type="button" disabled={cargando||!hayMas} onClick={()=>setPagina(p=>p+1)}>Siguiente</button>
  </div>
 </div>;
}
