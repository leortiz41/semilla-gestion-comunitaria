import Boton from '../../../shared/componentes/boton/Boton';
import {useState,useRef} from 'react';
import type {Abono} from '../tipos/pagos.types';
import {dinero} from '../utilidades/formatoFinanciero';
import {BotonDesembolso} from '../componentes/DocumentoDesembolso';
import EvidenciasDesembolso from '../componentes/EvidenciasDesembolso';
export default function FormularioConfirmacion({token,pago,guardando,onConfirmar,onCancelar}:{token:string;pago:Abono;guardando:boolean;onConfirmar:(d:{fechaEntrega:string;receptor:string;observaciones:string})=>Promise<boolean>;onCancelar:()=>void}){
 const hoy=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Tegucigalpa',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const [fechaEntrega,setFecha]=useState(hoy),[receptor,setReceptor]=useState(''),[observaciones,setObservaciones]=useState(''),[aceptado,setAceptado]=useState(false),[documentos,setDocumentos]=useState(true),[procesando,setProcesando]=useState(false);
 const bloqueo=useRef(false);
 return <section className="pagos-flujo__formulario"><h3>Confirmar desembolso</h3><p>{pago.proyecto} · {dinero(pago.monto)}</p><p className="pagos-nota">Método: {pago.metodo||'No registrado'}. Adjunta al menos un documento válido que respalde el desembolso realizado por Contabilidad.</p>
 <div className="pagos-flujo__acciones"><BotonDesembolso pago={pago} disabled={guardando||procesando}/></div>
 {documentos?<EvidenciasDesembolso token={token} pagoId={pago.id} pago={pago} mostrarOrden={false} editable={!guardando&&!procesando} onCerrar={()=>setDocumentos(false)}/>:<Boton variante="documental" type="button" disabled={guardando||procesando} onClick={()=>setDocumentos(true)}>Documentos de respaldo</Boton>}
 <form onSubmit={async e=>{e.preventDefault();if(bloqueo.current||guardando||!aceptado||!receptor.trim())return;bloqueo.current=true;setProcesando(true);try{await onConfirmar({fechaEntrega,receptor:receptor.trim(),observaciones:observaciones.trim()});}finally{bloqueo.current=false;setProcesando(false);}}}>
 <label>Fecha efectiva del desembolso *<input type="date" required max={hoy} value={fechaEntrega} onChange={e=>setFecha(e.target.value)}/></label>
 <label>Nombre de quien recibió el dinero *<input required maxLength={180} value={receptor} onChange={e=>setReceptor(e.target.value)}/></label>
 <label>Observaciones<input maxLength={2000} value={observaciones} onChange={e=>setObservaciones(e.target.value)}/></label>
 <label><span><input type="checkbox" checked={aceptado} onChange={e=>setAceptado(e.target.checked)}/> Verifiqué que Contabilidad realizó el desembolso y que existe un respaldo documental.</span></label>
 <p className="pagos-nota">El servidor verifica los documentos en R2 y los permisos antes de confirmar. La autoconfirmación del administrador queda registrada en Auditoría.</p>
 <div className="pagos-flujo__acciones"><Boton variante="primario" type="submit" disabled={guardando||procesando||!aceptado||!receptor.trim()||!fechaEntrega}>Confirmar desembolso</Boton><Boton variante="secundario" type="button" disabled={guardando||procesando} onClick={onCancelar}>Cancelar</Boton></div>
 </form></section>;
}
