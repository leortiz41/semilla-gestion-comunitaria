import type {Solicitud} from '../tipos/pagos.types';
import {fechaSolicitud,saldo,dinero} from '../utilidades/formatoFinanciero';
export default function TarjetaSolicitud({solicitud:s,autorizada=false,guardando=false,onRegistrar}:{solicitud:Solicitud;autorizada?:boolean;guardando?:boolean;onRegistrar?:()=>void}){
 return <article><strong>{s.concepto}</strong><span>{s.proyecto} · {s.proveedor||s.contratado||'Sin beneficiario'}</span><span>Fecha de solicitud: {fechaSolicitud(s.fecha)}</span>
 {autorizada?<><span>Autorizado: {dinero(s.monto)}</span><span>Registrado sin confirmar: {dinero(Math.max(0,s.reservado-s.confirmado))}</span><span>Confirmado: {dinero(s.confirmado)}</span><span>Disponible para registrar: {dinero(saldo(s))}</span>{onRegistrar&&<button disabled={saldo(s)<=0||guardando} type="button" onClick={onRegistrar}>Registrar desembolso</button>}</>:<span>{dinero(s.monto)} · {s.estado}</span>}
 </article>;
}
