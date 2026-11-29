import type {Abono} from '../tipos/pagos.types';
import {dinero,fechaSolicitud} from '../utilidades/formatoFinanciero';
export default function TarjetaDesembolso({pago:p,guardando,onConfirmar,onEvidencias}:{pago:Abono;guardando:boolean;onConfirmar?:()=>void;onEvidencias?:()=>void}){
 return <article><strong>{dinero(p.monto)}</strong><span>{p.proyecto} · {fechaSolicitud(p.fecha)}</span><span>{p.estado}</span>{onConfirmar&&p.estado==='REGISTRADO'&&<button type="button" disabled={guardando} onClick={onConfirmar}>Confirmar entrega del dinero</button>}{onEvidencias&&<button type="button" disabled={guardando} onClick={onEvidencias}>Documentos de respaldo</button>}</article>;
}
