import {useState,useRef} from 'react';
import type {Abono} from '../tipos/pagos.types';
import {dinero} from '../utilidades/formatoFinanciero';
import {BotonDesembolso} from '../componentes/DocumentoDesembolso';
import EvidenciasDesembolso from '../componentes/EvidenciasDesembolso';
const requisitos:Record<string,string>={EFECTIVO:'Recibo firmado',TRANSFERENCIA:'Comprobante de transferencia',CHEQUE:'Constancia de entrega y constancia de cobro del cheque',OTRO:'Otro respaldo documental'};
export default function FormularioConfirmacion({token,pago,guardando,onConfirmar,onCancelar}:{token:string;pago:Abono;guardando:boolean;onConfirmar:(d:{fechaEntrega:string;receptor:string;observaciones:string})=>Promise<boolean>;onCancelar:()=>void}){
 const hoy=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Tegucigalpa',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const [fechaEntrega,setFecha]=useState(hoy),[receptor,setReceptor]=useState(''),[observaciones,setObservaciones]=useState(''),[aceptado,setAceptado]=useState(false),[documentos,setDocumentos]=useState(true),[procesando,setProcesando]=useState(false);
 const bloqueo=useRef(false);
 return <section className="pagos-flujo__formulario"><h3>Confirmar entrega del dinero</h3><p>{pago.proyecto} · {dinero(pago.monto)}</p><p className="pagos-nota">Método: {pago.metodo||'No registrado'}. Respaldo requerido: {requisitos[pago.metodo||'']||'Método no válido'}.</p>
 <div className="pagos-flujo__acciones"><BotonDesembolso pago={pago} disabled={guardando||procesando}/></div>
 {documentos?<EvidenciasDesembolso token={token} pagoId={pago.id} pago={pago} mostrarOrden={false} editable={!guardando&&!procesando} onCerrar={()=>setDocumentos(false)}/>:<button type="button" disabled={guardando||procesando} onClick={()=>setDocumentos(true)}>Documentos de respaldo</button>}
 <form onSubmit={async e=>{e.preventDefault();if(bloqueo.current||guardando||!aceptado||!receptor.trim())return;bloqueo.current=true;setProcesando(true);try{await onConfirmar({fechaEntrega,receptor:receptor.trim(),observaciones:observaciones.trim()});}finally{bloqueo.current=false;setProcesando(false);}}}>
 <label>Fecha efectiva de entrega *<input type="date" required max={hoy} value={fechaEntrega} onChange={e=>setFecha(e.target.value)}/></label>
 <label>Nombre de quien recibió el dinero *<input required maxLength={180} value={receptor} onChange={e=>setReceptor(e.target.value)}/></label>
 <label>Observaciones<input maxLength={2000} value={observaciones} onChange={e=>setObservaciones(e.target.value)}/></label>
 <label><span><input type="checkbox" checked={aceptado} onChange={e=>setAceptado(e.target.checked)}/> Verifiqué la entrega efectiva y los documentos correspondientes.</span></label>
 <p className="pagos-nota">El servidor verifica los documentos en R2 y los permisos antes de confirmar. La autoconfirmación del administrador queda registrada en Auditoría.</p>
 <div className="pagos-flujo__acciones"><button type="submit" disabled={guardando||procesando||!aceptado||!receptor.trim()||!fechaEntrega}>Confirmar desembolso</button><button type="button" disabled={guardando||procesando} onClick={onCancelar}>Cancelar</button></div>
 </form></section>;
}
