import type {Solicitud} from '../tipos/pagos.types';
import {dinero,fechaSolicitud} from '../utilidades/formatoFinanciero';

export default function DetalleSolicitud({solicitud:s}:{solicitud:Solicitud}){
  const autorizada=s.estado==='APROBADA'||s.estado==='PAGADA';
  return <>
    <div className="pagos-bandeja__cabecera">
      <strong>{s.concepto}</strong><span>{s.estado}</span>
    </div>
    <p><strong>Proyecto:</strong> {s.proyecto}</p>
    <p><strong>Beneficiario:</strong> {s.proveedor||s.contratado||'Sin identificar'}</p>
    <p><strong>{autorizada?'Importe autorizado':'Importe solicitado'}:</strong> {dinero(s.monto)}</p>
    {autorizada&&<p><strong>Desembolso confirmado:</strong> {dinero(s.confirmado)}</p>}
    <p><strong>Solicitante:</strong> {s.solicitante||'No registrado'}</p>
    <p><strong>Fecha de solicitud:</strong> {fechaSolicitud(s.fecha)}</p>
    {s.revisor&&<p><strong>Revisó:</strong> {s.revisor}</p>}
    {s.revisadoEn&&<p><strong>Fecha de revisión:</strong> {new Date(s.revisadoEn).toLocaleString('es-HN')}</p>}
    {s.estado==='RECHAZADA'
      ? <p className="pagos-motivo-rechazo"><strong>Motivo del rechazo:</strong> {s.motivoRevision||'Sin motivo registrado.'}</p>
      : s.motivoRevision&&<p><strong>Observaciones:</strong> {s.motivoRevision}</p>}
  </>;
}
