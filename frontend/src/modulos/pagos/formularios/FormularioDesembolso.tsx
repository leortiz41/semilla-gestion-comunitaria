import Boton from '../../../shared/componentes/boton/Boton';
import SelectorBuscable from '../SelectorBuscable';
import type {useFlujoPagos} from '../hooks/useFlujoPagos';
import {saldo,dinero} from '../utilidades/formatoFinanciero';
export default function FormularioDesembolso({flujo}:{flujo:ReturnType<typeof useFlujoPagos>}){
 const {resumen,abono,setAbono,guardando,setFormulario,enviarAbono}=flujo;
 
 return <form onSubmit={e=>void enviarAbono(e)}>
    <SelectorBuscable etiqueta="Solicitud aprobada *" valor={abono.solicitudId}
     opciones={(resumen?.solicitudes||[]).filter(s=>s.estado==='APROBADA'&&saldo(s)>0)
      .map(s=>({id:s.id,nombre:s.proyecto+' · '+s.concepto+' · Disponible '+dinero(saldo(s))}))}
     alCambiar={solicitudId=>setAbono({...abono,solicitudId})} placeholder="Seleccionar solicitud"
     vacio="No hay solicitudes aprobadas para registrar un abono."/>
    <label>Importe del abono (L) *<input type="number" required min=".01" step=".01" value={abono.monto} onChange={e=>setAbono({...abono,monto:e.target.value})}/></label>
    <label>Método *<select value={abono.metodo} onChange={e=>setAbono({...abono,metodo:e.target.value})}>
     <option value="TRANSFERENCIA">Transferencia</option><option value="EFECTIVO">Efectivo</option><option value="CHEQUE">Cheque</option><option value="OTRO">Otro</option>
    </select></label>
    <label>Referencia<input maxLength={120} value={abono.referencia} onChange={e=>setAbono({...abono,referencia:e.target.value})}/></label>
    <p className="pagos-nota">Registrar no significa confirmar ni transferir fondos. La confirmación requiere evidencia y un usuario autorizado.</p>
    <div className="pagos-flujo__acciones"><Boton variante="primario" disabled={guardando} type="submit">Registrar abono</Boton><Boton variante="secundario" type="button" onClick={()=>setFormulario(null)}>Cancelar</Boton></div>
   </form>;
}
