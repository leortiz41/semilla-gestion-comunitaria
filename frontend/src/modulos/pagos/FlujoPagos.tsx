import BotonAccion from './componentes/BotonAccion';
import ModalFinanciero from './componentes/ModalFinanciero';
import FormularioConfirmacion from './formularios/FormularioConfirmacion';
import {useState} from 'react';
import EvidenciasDesembolso from './componentes/EvidenciasDesembolso';
import {filtrosSolicitud,useFlujoPagos} from './hooks/useFlujoPagos';
import TarjetaSolicitud from './componentes/TarjetaSolicitud';
import TablasDesembolsos from './componentes/TablasDesembolsos';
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
 const {filtroSolicitud,setFiltroSolicitud}=flujo;
 const solicitudes=resumen?.solicitudes??[];
 const visibles=filtroSolicitud==='TODAS'?solicitudes:solicitudes.filter(s=>s.estado===filtroSolicitud);
 const seleccionado=resumen?.pagos.find(p=>p.id===pagoConfirmar&&p.estado==='REGISTRADO');
 return <section className="pagos-flujo" aria-label="Ciclo de pagos por proyecto">
  <div className="pagos-flujo__cabecera">
   <div className="pagos-flujo__intro"><h2>{vista==='desembolsos'?'Gestión de desembolsos':'Gestión de contrataciones y solicitudes'}</h2>
   <p>Proyecto → Contratación o proveedor → Solicitud → Autorización → Abonos confirmados.</p></div>
   {(puedeSolicitar||puedeGestionar)&&<div className="pagos-flujo__acciones pagos-flujo__acciones-principales">
    {vista==='solicitudes'&&puedeGestionar&&<BotonAccion accion="detalle" etiqueta="Contratar personal" onClick={()=>setFormulario('contrato')}/>}
    {vista==='solicitudes'&&puedeSolicitar&&<BotonAccion accion="registrar" etiqueta="Solicitar pago" onClick={()=>setFormulario('solicitud')}/>}
    {vista==='desembolsos'&&puedeGestionar&&<BotonAccion accion="registrar" etiqueta="Registrar desembolso" onClick={()=>{setPagoConfirmar(null);setPagoDocumental(null);setAbono({solicitudId:'',monto:'',metodo:'TRANSFERENCIA',referencia:''});setFormulario('abono');}}/>}
   </div>}
  </div>
  {error&&<p role="alert" className="pagos-error">{error}</p>}
  {mensaje&&<p role="status" className="pagos-aviso">{mensaje}</p>}
  {cargando&&<p role="status">Consultando movimientos…</p>}
  {formulario&&opciones&&<ModalFinanciero titulo={formulario==='contrato'?'Registrar personal contratado':formulario==='solicitud'?'Nueva solicitud de pago':'Registrar desembolso'} ocupado={guardando} onCerrar={()=>setFormulario(null)}><div className="pagos-flujo__formulario">{error&&<p role="alert" className="pagos-error">{error}</p>}
   {formulario==='contrato'&&<FormularioContratacion flujo={flujo}/>}
   {formulario==='solicitud'&&<FormularioSolicitud flujo={flujo}/>}
   {formulario==='abono'&&<FormularioDesembolso flujo={flujo}/>}
  </div></ModalFinanciero>}
  {resumen&&vista==='solicitudes'&&<>
   <h3>Solicitudes registradas</h3>
   <div className="pagos-bandeja__tabs" role="group" aria-label="Filtrar solicitudes por estado">
    {filtrosSolicitud.map(([estado,nombre])=>{
     const cantidad=estado==='TODAS'?solicitudes.length:solicitudes.filter(s=>s.estado===estado).length;
     return <button key={estado} type="button" aria-pressed={filtroSolicitud===estado}
      onClick={()=>setFiltroSolicitud(estado)}>{nombre} ({cantidad})</button>;
    })}
   </div>
   {solicitudes.length===250&&<small className="pagos-nota">Los filtros se aplican a las 250 solicitudes más recientes.</small>}
   {visibles.length>0
    ? <div className="pagos-listado">{visibles.map(s=><TarjetaSolicitud key={s.id} solicitud={s}/>)}</div>
    : !cargando&&<p role="status" className="pagos-nota">{solicitudes.length
       ? 'No hay solicitudes en este estado.' : 'Todavía no hay solicitudes registradas.'}</p>}
  </>}
  {resumen&&vista==='desembolsos'&&<>
   {seleccionado&&puedeGestionar&&<ModalFinanciero titulo="Confirmación de desembolso" ocupado={guardando} onCerrar={()=>setPagoConfirmar(null)}>{error&&<p role="alert" className="pagos-error">{error}</p>}<FormularioConfirmacion key={seleccionado.id} token={token} pago={seleccionado} guardando={guardando} onCancelar={()=>setPagoConfirmar(null)} onConfirmar={async d=>{const ok=await ejecutar(`/abonos/${seleccionado.id}/confirmar`,d,'Abono confirmado y contabilizado.');if(ok)setPagoConfirmar(null);return ok;}}/></ModalFinanciero>}
   {pagoDocumental&&puedeGestionar&&<ModalFinanciero titulo="Documentos de respaldo" ocupado={guardando} onCerrar={()=>setPagoDocumental(null)}><EvidenciasDesembolso key={pagoDocumental} token={token} pagoId={pagoDocumental} editable={resumen.pagos.some(p=>p.id===pagoDocumental&&p.estado==='REGISTRADO')} onCerrar={()=>setPagoDocumental(null)}/></ModalFinanciero>}
   <TablasDesembolsos resumen={resumen} guardando={guardando} puedeGestionar={puedeGestionar}
    onRegistrar={s=>{setPagoConfirmar(null);setPagoDocumental(null);setAbono({solicitudId:s.id,monto:'',metodo:'TRANSFERENCIA',referencia:''});setFormulario('abono');}}
    onDocumentos={p=>{setFormulario(null);setPagoConfirmar(null);setPagoDocumental(p.id);}}
    onConfirmar={p=>{setFormulario(null);setPagoDocumental(null);setPagoConfirmar(p.id);}}/>
  </>}
 </section>;
}
