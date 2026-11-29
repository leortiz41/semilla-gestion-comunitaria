import FormularioConfirmacion from './formularios/FormularioConfirmacion';
import {useState} from 'react';
import EvidenciasDesembolso from './componentes/EvidenciasDesembolso';
import {useFlujoPagos} from './hooks/useFlujoPagos';
import TarjetaSolicitud from './componentes/TarjetaSolicitud';
import TarjetaDesembolso from './componentes/TarjetaDesembolso';
import FormularioContratacion from './formularios/FormularioContratacion';
import FormularioSolicitud from './formularios/FormularioSolicitud';
import FormularioDesembolso from './formularios/FormularioDesembolso';
export default function FlujoPagos({token,puedeSolicitar,puedeGestionar,onActualizar,vista='solicitudes'}:{
 token:string;puedeSolicitar:boolean;puedeGestionar:boolean;onActualizar:()=>void;vista?:'solicitudes'|'desembolsos';
}){
 const [pagoConfirmar,setPagoConfirmar]=useState<string|null>(null);
 const [pagoDocumental,setPagoDocumental]=useState<string|null>(null);
 const flujo=useFlujoPagos(token,onActualizar);
 const {opciones,resumen,cargando,error,mensaje,guardando,formulario,setFormulario,setAbono,ejecutar}=flujo;
 const seleccionado=resumen?.pagos.find(p=>p.id===pagoConfirmar&&p.estado==='REGISTRADO');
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
  {resumen&&vista==='solicitudes'&&<><h3>Solicitudes registradas</h3><div className="pagos-listado">{resumen.solicitudes.map(s=><TarjetaSolicitud key={s.id} solicitud={s}/>)}</div></>}
  {resumen&&vista==='desembolsos'&&<>
   <h3>Solicitudes autorizadas</h3>
   <div className="pagos-listado">{resumen.solicitudes.filter(s=>s.estado==='APROBADA').map(s=><TarjetaSolicitud key={s.id} solicitud={s} autorizada guardando={guardando} onRegistrar={puedeGestionar?()=>{setAbono({solicitudId:s.id,monto:'',metodo:'TRANSFERENCIA',referencia:''});setFormulario('abono');}:undefined}/>)}</div>
   <h3>Desembolsos pendientes de confirmación</h3>
   {seleccionado&&puedeGestionar&&<FormularioConfirmacion key={seleccionado.id} token={token} pago={seleccionado} guardando={guardando} onCancelar={()=>setPagoConfirmar(null)} onConfirmar={async d=>{const ok=await ejecutar(`/abonos/${seleccionado.id}/confirmar`,d,'Abono confirmado y contabilizado.');if(ok)setPagoConfirmar(null);return ok;}}/>}
   <div className="pagos-listado">{resumen.pagos.filter(p=>p.estado==='REGISTRADO').map(p=><TarjetaDesembolso key={p.id} pago={p} guardando={guardando} onEvidencias={puedeGestionar?()=>setPagoDocumental(p.id):undefined} onConfirmar={puedeGestionar?()=>{setPagoDocumental(null);setPagoConfirmar(p.id);}:undefined}/>)}
   {pagoDocumental&&puedeGestionar&&<EvidenciasDesembolso key={pagoDocumental} token={token} pagoId={pagoDocumental} editable={resumen.pagos.some(p=>p.id===pagoDocumental&&p.estado==='REGISTRADO')} onCerrar={()=>setPagoDocumental(null)}/>}
   {!resumen.pagos.length&&<p>Aún no se han registrado abonos.</p>}</div>
  </>}
 </section>;
}
