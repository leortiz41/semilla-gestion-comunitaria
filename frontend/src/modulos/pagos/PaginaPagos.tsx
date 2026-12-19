import {useModalTeclado} from '../../shared/componentes/modal-operativo/useModalTeclado';
import Boton from '../../shared/componentes/boton/Boton';
import TarjetaIndicador from '../../shared/componentes/tarjeta-indicador/TarjetaIndicador';
import {ClipboardList,Clock3,BadgeCheck} from 'lucide-react';
import HistorialPagos from './componentes/HistorialPagos';
import ModalFinanciero from './componentes/ModalFinanciero';
import DetalleSolicitud from './componentes/DetalleSolicitud';
import { useEffect, useState, type FormEvent } from 'react';
import FlujoPagos from './FlujoPagos';
import BandejaAprobaciones from './BandejaAprobaciones';
import GestorContratos from './GestorContratos';
import '../../estilos/modulos/paginaModuloBase.css';
import '../../estilos/modulos/pagos/pagos.css';
import {solicitarApi as api,obtenerSolicitudPago} from './servicios/pagos.api';
import type {TipoProveedor,Proveedor,Formulario,Resumen,Solicitud} from './tipos/pagos.types';
import {dinero} from './utilidades/formatoFinanciero';
const vacio:Formulario={nombre:'',tipo:'PROVEEDOR',categoria:'',telefono:'',email:'',rtn:'',propietario:'',direccion:'',observaciones:'',activo:true};
type AvisoSolicitud = {tipo:'cargando'} | {tipo:'error';mensaje:string}
 | {tipo:'detalle'|'revision';solicitud:Solicitud};
export default function PaginaPagos({token,puedeSolicitar,puedeGestionar,solicitudInicialId}:{
 token:string;puedeSolicitar:boolean;puedeGestionar:boolean;solicitudInicialId?:string;
}){
 const [vista,setVista]=useState<'pagos'|'aprobaciones'|'desembolsos'|'historial'|'proveedores'|'contratos'>('pagos');
 const [aviso,setAviso]=useState<AvisoSolicitud|null>(solicitudInicialId?{tipo:'cargando'}:null);
 const consultarAviso=aviso?.tipo==='cargando';
 useEffect(()=>{
  if(!consultarAviso||!solicitudInicialId)return;
  const control=new AbortController();
  obtenerSolicitudPago(token,solicitudInicialId,control.signal).then(({solicitud,puedeRevisar})=>{
   if(control.signal.aborted)return;
   const revisar=puedeGestionar&&puedeRevisar&&solicitud.estado==='SOLICITADA';
   setVista(revisar?'aprobaciones':'pagos');
   setAviso({tipo:revisar?'revision':'detalle',solicitud});
  }).catch((e:Error)=>{
   if(!control.signal.aborted)setAviso({tipo:'error',mensaje:e.message});
  });
  return()=>control.abort();
 },[consultarAviso,solicitudInicialId,token,puedeGestionar]);
 const [proveedores,setProveedores]=useState<Proveedor[]>([]);
 const [tipos,setTipos]=useState<TipoProveedor[]>([]);
 const [nuevoTipo,setNuevoTipo]=useState(false);
 const [nombreTipo,setNombreTipo]=useState('');
 const [descripcionTipo,setDescripcionTipo]=useState('');
 const [resumen,setResumen]=useState<Resumen|null>(null);
 const [filtro,setFiltro]=useState('');
 const [formulario,setFormulario]=useState<Formulario|null>(null);
 const [editando,setEditando]=useState<string|null>(null);
 const [error,setError]=useState('');
 const [mensaje,setMensaje]=useState('');
 const [cargando,setCargando]=useState(true);
 const [guardando,setGuardando]=useState(false);
 const modalProveedor=useModalTeclado({abierto:Boolean(formulario)&&puedeGestionar,ocupado:guardando,onCerrar:()=>setFormulario(null)});
 const [version,setVersion]=useState(0);
 useEffect(()=>{let activo=true;setCargando(true);setError('');
  Promise.all([
    api<{proveedores:Proveedor[]}>(token,'/proveedores'),
    api<Resumen>(token,'/pagos/resumen'),
    api<{tipos:TipoProveedor[]}>(token,'/proveedores/tipos'),
   ]).then(([p,r,t])=>{if(activo){setProveedores(p.proveedores);setResumen(r);setTipos(t.tipos);}})
   .catch((e:Error)=>{if(activo)setError(e.message);})
   .finally(()=>{if(activo)setCargando(false);});
  return()=>{activo=false;};
 },[token,version]);
 function abrir(p?:Proveedor){setNuevoTipo(false);setNombreTipo('');setDescripcionTipo('');setError('');
  setEditando(p?.id||null);setFormulario(p?{
  nombre:p.nombre,tipo:p.tipo,categoria:p.categoria||'',telefono:p.telefono||'',email:p.email||'',rtn:p.rtn||'',
  propietario:p.propietario||'',direccion:p.direccion||'',observaciones:p.observaciones||'',activo:p.activo}:{...vacio});}
 async function crearTipo(){
  const nombre=nombreTipo.trim();
  if(!nombre||guardando)return;
  setGuardando(true);setError('');
  try{
   const {tipo}=await api<{tipo:TipoProveedor}>(token,'/proveedores/tipos',{
    method:'POST',body:JSON.stringify({nombre,descripcion:descripcionTipo.trim()}),
   });
   setTipos(actual=>[...actual,tipo]);
   setFormulario(actual=>actual?{...actual,tipo:tipo.codigo}:null);
   setNuevoTipo(false);setNombreTipo('');setDescripcionTipo('');
  }catch(err){setError(err instanceof Error?err.message:'No fue posible guardar el nuevo tipo.');}
  finally{setGuardando(false);}
 }
 async function guardar(e:FormEvent){e.preventDefault();if(!formulario||guardando)return;
  setGuardando(true);setError('');
  try{await api(token,editando?`/proveedores/${editando}`:'/proveedores',{method:editando?'PUT':'POST',body:JSON.stringify(formulario)});
   setMensaje(editando?'Ficha actualizada correctamente.':'Proveedor o contratista registrado.');
   setFormulario(null);setVersion(n=>n+1);
  }catch(err){setError(err instanceof Error?err.message:'No se pudo guardar.');}finally{setGuardando(false);}
 }
 return <section className="pagina-modulo pagos-pagina" aria-labelledby="titulo-pagos">
  <header className="pagina-modulo__encabezado"><p className="pagina-modulo__etiqueta">Gestión financiera</p>
   <h1 className="pagina-modulo__titulo" id="titulo-pagos">Pagos y contrataciones</h1>
   <p className="pagina-modulo__descripcion">Gestioná los proveedores y consultá solicitudes, personal contratado y pagos vinculados a proyectos.</p>
  </header>
  <nav className="pagos-pestanas pagos-navegacion" aria-label="Vistas financieras">
   {([
    {id:'pagos',nombre:'Solicitudes',icono:'M5 3h14v18H5z M8 8h8M8 12h8M8 16h5',visible:true},
    {id:'aprobaciones',nombre:'Aprobaciones',icono:'M5 4h14v17H5z M8 12l3 3 5-6',visible:puedeGestionar},
    {id:'desembolsos',nombre:'Desembolsos',icono:'M3 6h18v12H3z M3 10h18M16 14h2',visible:puedeGestionar},
    {id:'historial',nombre:'Historial',icono:'M3 12a9 9 0 1 1 3 7M3 4v8h8 M12 7v5l3 2',visible:puedeGestionar},
    {id:'proveedores',nombre:'Proveedores',icono:'M3 21V8l9-5 9 5v13z M9 21v-6h6v6M7 10h2m6 0h2',visible:true},
    {id:'contratos',nombre:'Contratos',icono:'M5 3h10l4 4v14H5z M15 3v5h4M8 12h8M8 16h5',visible:true}
   ] as {id:typeof vista;nombre:string;icono:string;visible:boolean}[]).filter(p=>p.visible).map(p=><button key={p.id} type="button" aria-pressed={vista===p.id} onClick={()=>setVista(p.id)}>
    <svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={p.icono}/></svg>
    <span>{p.nombre}</span>{p.id==='aprobaciones'&&resumen&&resumen.solicitudes.some(s=>s.estado==='SOLICITADA')&&<small className="pagos-nav-contador">{resumen.solicitudes.filter(s=>s.estado==='SOLICITADA').length}</small>}
   </button>)}
  </nav>
  {error&&<p className="pagos-error" role="alert">{error}</p>}
  {mensaje&&<p className="pagos-aviso" role="status">{mensaje}</p>}
  {cargando&&<p role="status">Cargando información…</p>}
  {aviso&&aviso.tipo!=='revision'&&<ModalFinanciero titulo="Detalle de solicitud" onCerrar={()=>setAviso(null)}>
   {aviso.tipo==='cargando'&&<p role="status">Consultando solicitud…</p>}
   {aviso.tipo==='error'&&<p role="alert" className="pagos-error">{aviso.mensaje}</p>}
   {aviso.tipo==='detalle'&&<section className="pagos-tabla-detalle">
     <DetalleSolicitud solicitud={aviso.solicitud}/>
   </section>}
  </ModalFinanciero>}
  {vista==='pagos'&&!consultarAviso&&resumen&&<>
   <div className="pagos-indicadores">
    <TarjetaIndicador etiqueta="Solicitudes registradas" valor={resumen.solicitudes.length} tono="azul" icono={<ClipboardList size={19}/>} />
    <TarjetaIndicador etiqueta="Pendientes de aprobación" valor={resumen.solicitudes.filter(s=>s.estado==='SOLICITADA').length} tono="naranja" icono={<Clock3 size={19}/>} />
    <TarjetaIndicador etiqueta="Total confirmado" valor={dinero(resumen.pagos.filter(p=>p.estado==='CONFIRMADO').reduce((n,p)=>n+p.monto,0))} tono="verde" icono={<BadgeCheck size={19}/>} />
   </div>
   <FlujoPagos token={token} puedeSolicitar={puedeSolicitar} puedeGestionar={puedeGestionar} onActualizar={()=>setVersion(n=>n+1)}/>

  </>}
  {vista==='desembolsos'&&puedeGestionar&&<FlujoPagos key="desembolsos" vista="desembolsos" token={token} puedeSolicitar={false} puedeGestionar={puedeGestionar} onActualizar={()=>setVersion(n=>n+1)}/>}
  {vista==='historial'&&puedeGestionar&&resumen&&<HistorialPagos token={token}/>}
  {vista==='aprobaciones'&&puedeGestionar&&<BandejaAprobaciones token={token} puedeGestionar={puedeGestionar}
    solicitudAviso={aviso?.tipo==='revision'?aviso.solicitud:undefined}
    onCerrarAviso={()=>setAviso(null)} onActualizar={()=>setVersion(n=>n+1)}/>}
  {vista==='contratos'&&<GestorContratos token={token} puedeGestionar={puedeGestionar}/>}
  {vista==='proveedores'&&<>
   <div className="pagos-herramientas">
    <label htmlFor="pagos-buscar-proveedor">Buscar proveedor o contratista <input id="pagos-buscar-proveedor" type="search" value={filtro} onChange={e=>setFiltro(e.target.value)} placeholder="Nombre o especialidad"/></label>
    {puedeGestionar&&<Boton variante="primario" type="button" onClick={()=>abrir()}>+ Registrar proveedor o contratista</Boton>}
   </div>
   <div className="pagos-listado">{proveedores.filter(p=>(p.nombre+' '+(p.categoria||'')).toLowerCase().includes(filtro.toLowerCase())).map(p=>
    <article key={p.id}><strong>{p.nombre}</strong><span>{p.tipo} · {p.categoria||'Sin especialidad'}</span>
      <span>{p.telefono||'Sin teléfono'} · {p.activo?'Activo':'Inactivo'}</span>
      {puedeGestionar&&<Boton variante="advertencia" type="button" onClick={()=>abrir(p)}>Editar ficha</Boton>}</article>)}
    {!cargando&&!proveedores.length&&<p>No existen proveedores registrados.</p>}</div>
  </>}
  {formulario&&puedeGestionar&&<div className="pagos-modal-fondo" role="presentation" onMouseDown={e=>{if(e.currentTarget===e.target)modalProveedor.cerrar();}}>
   <section ref={modalProveedor.ref} tabIndex={-1} className="pagos-modal" role="dialog" aria-modal="true" aria-labelledby="titulo-proveedor">
    <h2 id="titulo-proveedor">{editando?'Editar':'Registrar'} proveedor o contratista</h2>
    <form onSubmit={e=>void guardar(e)}>
     <label>Nombre comercial o completo *
      <input required maxLength={180} value={formulario.nombre}
       onChange={e=>setFormulario({...formulario,nombre:e.target.value})}
       placeholder="Ej. Ferretería El Centro o nombre de la persona"/>
      <small className="pagos-ayuda">Escribí el nombre de la empresa o de la persona que prestará el servicio.</small>
     </label>
     <label>Tipo *
      <select required value={nuevoTipo?'__crear__':formulario.tipo} disabled={guardando}
       onChange={e=>{
        if(e.target.value==='__crear__'){setNuevoTipo(true);return;}
        setNuevoTipo(false);setFormulario({...formulario,tipo:e.target.value});
       }}>
       {tipos.map(t=><option key={t.codigo} value={t.codigo}>{t.nombre}</option>)}
       <option value="__crear__">+ Crear nuevo tipo…</option>
      </select>
      <small className="pagos-ayuda">Clasificá qué clase de proveedor es. Ej.: Contratista para una obra o Servicios para transporte.</small>
     </label>
     {nuevoTipo&&<div className="pagos-nuevo-tipo">
      <h3>Crear tipo de proveedor</h3>
      <label>Nombre del nuevo tipo *
       <input maxLength={80} value={nombreTipo} onChange={e=>setNombreTipo(e.target.value)}
        placeholder="Ej. Transporte comunitario"/>
       <small className="pagos-ayuda">Escribí una categoría general reutilizable, no el nombre de una persona.</small>
      </label>
      <label>Descripción breve (opcional)
       <input maxLength={240} value={descripcionTipo} onChange={e=>setDescripcionTipo(e.target.value)}
        placeholder="Ej. Traslado de materiales y brigadas"/>
       <small className="pagos-ayuda">Explicá qué tipo de contratación incluirá esta categoría.</small>
      </label>
      <div className="pagos-acciones-tipo">
       <Boton variante="secundario" type="button" disabled={guardando} onClick={()=>setNuevoTipo(false)}>Cancelar</Boton>
       <Boton variante="primario" type="button" disabled={guardando||nombreTipo.trim().length<2}
        onClick={()=>void crearTipo()}>Guardar y seleccionar tipo</Boton>
      </div>
     </div>}
     {(['categoria','rtn','propietario','telefono','email','direccion','observaciones'] as const).map(k=>
      <label key={k}>{({categoria:'Especialidad',rtn:'RTN',propietario:'Responsable',telefono:'Teléfono',email:'Correo',direccion:'Dirección',observaciones:'Observaciones'} as const)[k]}
       <input maxLength={k==='observaciones'?2000:k==='direccion'?1000:k==='categoria'?100:k==='rtn'?30:180}
        value={formulario[k]} onChange={e=>setFormulario({...formulario,[k]:e.target.value})}
        placeholder={({
          categoria:'Ej. Albañilería, soldadura, materiales',
          rtn:'RTN, si lo proporciona',
          propietario:'Nombre del representante o encargado',
          telefono:'Ej. +504 9999-9999',
          email:'Ej. contacto@empresa.com',
          direccion:'Dirección de referencia',
          observaciones:'Información útil para futuras contrataciones',
        } as const)[k]}/>
       <small className="pagos-ayuda">{({
          categoria:'Detallá el oficio, producto o servicio específico que ofrece.',
          rtn:'Registro Tributario Nacional, si corresponde; es opcional.',
          propietario:'Persona responsable con quien la organización se comunica.',
          telefono:'Número de contacto, preferiblemente con código de país.',
          email:'Correo electrónico para consultas y documentación.',
          direccion:'Ubicación o referencia donde opera el proveedor.',
          observaciones:'Anotá condiciones o información relevante; evitá incluir contraseñas o cuentas bancarias.',
        } as const)[k]}</small>
      </label>)}
     {editando&&<label><input type="checkbox" checked={formulario.activo} onChange={e=>setFormulario({...formulario,activo:e.target.checked})}/> Activo</label>}
     <footer><Boton variante="secundario" type="button" disabled={guardando} onClick={modalProveedor.cerrar}>Cancelar</Boton>
      <Boton variante="primario" type="submit" disabled={guardando||nuevoTipo}>{guardando?'Guardando…':'Guardar'}</Boton></footer>
    </form>
   </section>
  </div>}
 </section>;
}
