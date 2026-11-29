import type {Abono} from '../tipos/pagos.types';
import {dinero,fechaSolicitud} from '../utilidades/formatoFinanciero';
export default function TarjetaDesembolso({pago:p,guardando,onConfirmar}:{pago:Abono;guardando:boolean;onConfirmar?:()=>void}){
 return <article><strong>{dinero(p.monto)}</strong><span>{p.proyecto} · {fechaSolicitud(p.fecha)}</span><span>{p.estado}</span>{onConfirmar&&p.estado==='REGISTRADO'&&<button type="button" disabled={guardando} onClick={onConfirmar}>Confirmar entrega del dinero</button>}</article>;
}
