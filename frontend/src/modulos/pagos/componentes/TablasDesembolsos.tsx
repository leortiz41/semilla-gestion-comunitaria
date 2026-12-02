import BotonAccion from './BotonAccion';
import type {Abono,Solicitud,Resumen} from '../tipos/pagos.types';
import {dinero,fechaSolicitud,saldo} from '../utilidades/formatoFinanciero';
import TablaFinanciera from './TablaFinanciera';
export default function TablasDesembolsos({resumen,guardando,puedeGestionar,onRegistrar,onDocumentos,onConfirmar}:{resumen:Resumen;guardando:boolean;puedeGestionar:boolean;onRegistrar:(s:Solicitud)=>void;onDocumentos:(p:Abono)=>void;onConfirmar:(p:Abono)=>void}){
 const solicitudes=resumen.solicitudes.filter(s=>s.estado==='APROBADA');
 const pendientes=resumen.pagos.filter(p=>p.estado==='REGISTRADO');
 const solicitud=(p:Abono)=>resumen.solicitudes.find(s=>s.id===p.solicitudId);
 const beneficiario=(s?:Solicitud)=>s?.proveedor||s?.contratado||'—';
 return <>
 <TablaFinanciera titulo="Registro de desembolsos" filas={solicitudes} textoBusqueda={s=>[s.concepto,s.proyecto,beneficiario(s)].join(' ')} fecha={s=>s.fecha} proyecto={s=>s.proyecto} columnas={[
 {titulo:'Solicitud / Proyecto',celda:s=><><strong>{s.concepto}</strong><small>{s.proyecto}</small></>},
 {titulo:'Beneficiario',celda:s=>beneficiario(s)},{titulo:'Fecha',celda:s=>fechaSolicitud(s.fecha)},
 {titulo:'Autorizado',moneda:true,celda:s=>dinero(s.monto)},
 {titulo:'Pendiente',moneda:true,celda:s=>dinero(Math.max(0,s.reservado-s.confirmado))},
 {titulo:'Confirmado',moneda:true,celda:s=>dinero(s.confirmado)},
 {titulo:'Disponible',moneda:true,celda:s=>dinero(saldo(s))},
 {titulo:'Acciones',celda:s=>puedeGestionar?<BotonAccion accion="registrar" etiqueta="Registrar" disabled={guardando||saldo(s)<=0} onClick={()=>onRegistrar(s)}/>:null}
 ]}/>
 <TablaFinanciera titulo="Desembolsos pendientes de confirmar" filas={pendientes} textoBusqueda={p=>[p.proyecto,p.metodo,solicitud(p)?.concepto,beneficiario(solicitud(p))].join(' ')} fecha={p=>p.fecha} proyecto={p=>p.proyecto} estado={p=>p.metodo||'Sin método'} columnas={[
 {titulo:'Solicitud / Proyecto',celda:p=><><strong>{solicitud(p)?.concepto||'Desembolso'}</strong><small>{p.proyecto}</small></>},
 {titulo:'Beneficiario',celda:p=>beneficiario(solicitud(p))},{titulo:'Fecha',celda:p=>fechaSolicitud(p.fecha)},
 {titulo:'Método',celda:p=>p.metodo||'—'},{titulo:'Importe',moneda:true,celda:p=>dinero(p.monto)},
 {titulo:'Acciones',celda:p=>puedeGestionar?<div className="pagos-tabla-acciones"><BotonAccion accion="documentos" etiqueta="Documentos" disabled={guardando} onClick={()=>onDocumentos(p)}/><BotonAccion accion="confirmar" etiqueta="Confirmar" disabled={guardando} onClick={()=>onConfirmar(p)}/></div>:null}
 ]}/>
 </>;
}
