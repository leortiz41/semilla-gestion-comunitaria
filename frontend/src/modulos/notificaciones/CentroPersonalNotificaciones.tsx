import '../../estilos/modulos/notificaciones/centroPersonal.css';
import {useEffect,useState} from 'react';
import {obtenerHistorialNotificaciones,type DestinoProyecto,type FiltrosHistorialNotificaciones} from '../../lib/api';
import {useNotificacionesInternas} from '../../contextos/NotificacionesProvider';
const inicial: FiltrosHistorialNotificaciones={pagina:1,categoria:'',estado:'',dias:'0',busqueda:''};
export default function CentroPersonalNotificaciones({token,alVolver,alAbrirPagos,alAbrirProyectos}:{token:string;alVolver:()=>void;alAbrirPagos?:(id:string)=>void;alAbrirProyectos?:(d:DestinoProyecto)=>void}){
 const [f,setF]=useState(inicial);
 const [texto,setTexto]=useState('');
 const [resultado,setResultado]=useState<Awaited<ReturnType<typeof obtenerHistorialNotificaciones>>|null>(null);
 const [error,setError]=useState('');
 const [cargando,setCargando]=useState(true);
 const [revision,setRevision]=useState(0);
 const {datos,marcar,ocupado,error:errorBandeja}=useNotificacionesInternas();
 useEffect(()=>{let activo=true;setCargando(true);setError('');
  obtenerHistorialNotificaciones(token,f).then(r=>{if(activo){setResultado(r);setCargando(false);}},()=>{if(activo){setResultado(null);setError('No se pudo cargar el historial.');setCargando(false);}});
  return()=>{activo=false;};
 },[token,f,revision,datos]);
 function filtro(k:'categoria'|'estado'|'dias',v:string){setF(a=>({...a,[k]:v,pagina:1}));}
 return <section className="centro-personal" aria-labelledby="centro-personal-titulo">
  <header className="centro-personal__encabezado"><div><p className="eyebrow">Mi cuenta / Notificaciones</p><h1 id="centro-personal-titulo">Centro personal de notificaciones</h1><p>Consultá y organizá tus avisos.</p></div><button type="button" className="secondary-button" onClick={alVolver}>← Volver a Mi perfil</button></header>
  <div className="panel-card centro-personal__filtros">
  <div className="centro-personal__filtros-titulo"><h2>Filtrar historial</h2><span className="centro-personal__contador">{datos?.noLeidas??'—'} sin leer</span></div>
  <form onSubmit={e=>{e.preventDefault();setF(a=>({...a,busqueda:texto.trim(),pagina:1}));}} className="centro-personal__form">
   <label className="centro-personal__busqueda">Buscar<input value={texto} maxLength={120} onChange={e=>setTexto(e.target.value)} placeholder="Título o mensaje"/></label>
   <label>Categoría<select value={f.categoria} onChange={e=>filtro('categoria',e.target.value)}><option value="">Todas</option>{['proyectos','actividades','pagos','vencimientos','otros'].map(c=><option key={c} value={c}>{c[0].toUpperCase()+c.slice(1)}</option>)}</select></label>
   <label>Estado<select value={f.estado} onChange={e=>filtro('estado',e.target.value)}><option value="">Todos</option><option value="leidas">Leídas</option><option value="pendientes">Sin leer</option></select></label>
   <label>Período<select value={f.dias} onChange={e=>filtro('dias',e.target.value)}><option value="0">Todo el historial</option>{[7,30,90].map(d=><option key={d} value={d}>Últimos {d} días</option>)}</select></label>
   <div className="centro-personal__botones"><button type="submit" className="primary-button">Buscar</button>
   <button type="button" className="secondary-button" onClick={()=>{setTexto('');setF({...inicial});}}>Limpiar filtros</button></div>
  </form>
  </div>
  <div className="centro-personal__acciones">
   <button type="button" className="secondary-button" disabled={ocupado||!datos?.noLeidas} onClick={()=>void marcar().then(()=>setRevision(x=>x+1))}>Marcar todas como leídas</button>
   <button type="button" className="secondary-button" onClick={()=>setRevision(x=>x+1)}>Actualizar</button>
  </div>
  {(error||errorBandeja)&&<p role="alert">{error||errorBandeja}</p>}
  {cargando?<p role="status">Consultando historial…</p>:resultado&&<>
   {!resultado.notificaciones.length&&<p>No hay notificaciones con estos filtros.</p>}
   <div className="centro-personal__lista">{resultado.notificaciones.map(n=>{
    const proyecto=alAbrirProyectos&&n.destinoProyecto;const pago=alAbrirPagos&&n.destinoPago;
    return <article key={n.id} className={'centro-personal__item'+(n.leidoEn?'':' no-leida')}>
     <strong>{n.titulo}</strong><p>{proyecto?[proyecto.proyecto,proyecto.comunidad,proyecto.actividad].filter(Boolean).join(' · '):pago?pago.concepto+' · '+pago.proyecto:n.destinoProyecto!==undefined||n.destinoPago!==undefined?'El detalle de este aviso ya no está disponible.':n.mensaje}</p>
     <small>{new Date(n.creadoEn).toLocaleString('es-HN')} · {n.leidoEn?'Leída':'Sin leer'}</small>
     <div className="campana-notificaciones__acciones">
      {!n.leidoEn&&<button type="button" className="text-button" disabled={ocupado} onClick={()=>void marcar(n.id).then(()=>setRevision(x=>x+1))}>Marcar como leída</button>}
      {proyecto&&alAbrirProyectos&&<button type="button" className="text-button" onClick={()=>alAbrirProyectos(proyecto)}>Ver proyecto →</button>}
      {pago&&alAbrirPagos&&<button type="button" className="text-button" onClick={()=>alAbrirPagos(pago.solicitudId)}>Ver solicitud →</button>}
     </div>
    </article>;
   })}</div>
   <div className="centro-personal__paginacion">
    <button type="button" className="secondary-button" disabled={f.pagina===1} onClick={()=>setF(a=>({...a,pagina:a.pagina-1}))}>Anterior</button>
    <span>Página {f.pagina}</span>
    <button type="button" className="secondary-button" disabled={!resultado.hayMas} onClick={()=>setF(a=>({...a,pagina:a.pagina+1}))}>Siguiente</button>
   </div>
  </>}
 </section>;
}
