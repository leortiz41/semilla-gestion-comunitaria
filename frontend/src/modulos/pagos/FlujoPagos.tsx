import {useFlujoPagos} from './hooks/useFlujoPagos';
import {fechaSolicitud,saldo,dinero} from './utilidades/formatoFinanciero';
import FormularioContratacion from './formularios/FormularioContratacion';
import FormularioSolicitud from './formularios/FormularioSolicitud';
import FormularioDesembolso from './formularios/FormularioDesembolso';
export default function FlujoPagos({token,puedeSolicitar,puedeGestionar,onActualizar,vista='solicitudes'}:{
 token:string;puedeSolicitar:boolean;puedeGestionar:boolean;onActualizar:()=>void;vista?:'solicitudes'|'desembolsos';
}){
 const flujo=useFlujoPagos(token,onActualizar);
 const {opciones,resumen,cargando,error,mensaje,guardando,formulario,setFormulario,setAbono,ejecutar}=flujo;
 return <section className="pagos-flujo" aria-label="Ciclo de pagos por proyecto">
  <div className="pagos-flujo__cabecera">
   <h2>{vista==='desembolsos'?'Gestión de desembolsos':'Gestión de contrataciones y solicitudes'}</h2>
   <p>Proyecto → Contratación o proveedor → Solicitud → Autorización → Abonos confirmados.</p>
   {(puedeSolicitar||puedeGestionar)&&<div className="pagos-flujo__acciones">
    {vista==='solicitudes'&&puedeGestionar&&<button type="button" onClick={()=>setFormulario('contrato')}>+ Contratar personal</button>}
    {vista==='solicitudes'&&puedeSolicitar&&<button type="button" onClick={()=>setFormulario('solicitud')}>+ Solicitar pago</button>}
    {vista==='desembolsos'&&puedeGestionar&&<button type="button" onClick={()=>setFormulario('abono')}>+ Registrar desembolso</button>}
   </div>}
  </div>
  {error&&<p role="alert" className="pagos-error">{error}</p>}
  {mensaje&&<p role="status" className="pagos-aviso">{mensaje}</p>}
  {cargando&&<p role="status">Consultando movimientos…</p>}
  {formulario&&opciones&&<div className="pagos-flujo__formulario">
   <h3>{formulario==='contrato'?'Registrar personal contratado':formulario==='solicitud'?'Nueva solicitud de pago':'Registrar abono administrativo'}</h3>
   {formulario==='contrato'&&<FormularioContratacion flujo={flujo}/>}
   {formulario==='solicitud'&&<FormularioSolicitud flujo={flujo}/>}
   {formulario==='abono'&&<FormularioDesembolso flujo={flujo}/>}
  </div>}
  {resumen&&vista==='solicitudes'&&<><h3>Solicitudes registradas</h3><div className="pagos-listado">{resumen.solicitudes.map(s=><article key={s.id}><strong>{s.concepto}</strong><span>{s.proyecto} · {s.proveedor||s.contratado||'Sin beneficiario'}</span><span>Fecha de solicitud: {fechaSolicitud(s.fecha)}</span><span>{dinero(s.monto)} · {s.estado}</span></article>)}</div></>}
  {resumen&&vista==='desembolsos'&&<>
   <h3>Solicitudes autorizadas</h3>
   <div className="pagos-listado">{resumen.solicitudes.filter(s=>s.estado==='APROBADA').map(s=><article key={s.id}><strong>{s.concepto}</strong><span>{s.proyecto} · {s.proveedor||s.contratado||'Sin beneficiario'}</span><span>Fecha de solicitud: {fechaSolicitud(s.fecha)}</span><span>Autorizado: {dinero(s.monto)}</span><span>Registrado sin confirmar: {dinero(Math.max(0,s.reservado-s.confirmado))}</span><span>Confirmado: {dinero(s.confirmado)}</span><span>Disponible para registrar: {dinero(saldo(s))}</span>{puedeGestionar&&<button disabled={saldo(s)<=0||guardando} type="button" onClick={()=>{setAbono({solicitudId:s.id,monto:'',metodo:'TRANSFERENCIA',referencia:''});setFormulario('abono');}}>Registrar desembolso</button>}</article>)}</div>
   <h3>Desembolsos pendientes de confirmación</h3>
   <div className="pagos-listado">{resumen.pagos.filter(p=>p.estado==='REGISTRADO').map(p=><article key={p.id}>
    <strong>{dinero(p.monto)}</strong><span>{p.proyecto} · {p.fecha}</span><span>{p.estado}</span>
    {puedeGestionar&&p.estado==='REGISTRADO'&&<button type="button" disabled={guardando}
     onClick={()=>{if(window.confirm('¿Verificaste que el dinero fue entregado al beneficiario?'))void ejecutar(`/abonos/${p.id}/confirmar`,{},'Abono confirmado y contabilizado.');}}>Confirmar entrega del dinero</button>}
   </article>)}
   {!resumen.pagos.length&&<p>Aún no se han registrado abonos.</p>}</div>
  </>}
 </section>;
}
