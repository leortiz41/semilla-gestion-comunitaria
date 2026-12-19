import BotonDocumento from '../../../componentes/documentos/BotonDocumento';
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
    <BotonDocumento titulo={autorizada?'Autorización de solicitud de pago':'Solicitud de pago'} etiqueta="Imprimir / PDF" >
      <p><strong>Referencia:</strong> {s.id}</p>
      <p><strong>Estado:</strong> {s.estado}</p>
      <dl className="documento-datos">
        <dt>Concepto</dt><dd>{s.concepto}</dd><dt>Proyecto</dt><dd>{s.proyecto}</dd>
        <dt>Beneficiario</dt><dd>{s.proveedor||s.contratado||'Sin identificar'}</dd>
        <dt>Fecha de solicitud</dt><dd>{fechaSolicitud(s.fecha)}</dd>
        <dt>Solicitante</dt><dd>{s.solicitanteNombre||s.solicitante||'No registrado'}</dd>
        <dt>{autorizada?'Importe autorizado':'Importe solicitado'}</dt><dd>{dinero(s.monto)}</dd>
        {autorizada&&<><dt>Desembolso confirmado</dt><dd>{dinero(s.confirmado)}</dd></>}
        <dt>Revisó</dt><dd>{s.revisor||'Sin revisión registrada'}</dd>
        <dt>Fecha de revisión</dt><dd>{s.revisadoEn?new Date(s.revisadoEn).toLocaleString('es-HN'):'—'}</dd>
        <dt>Observaciones de revisión</dt><dd>{s.motivoRevision||'—'}</dd>
      </dl>
      <p>{autorizada?'La autorización no constituye comprobante de entrega ni recibo de dinero.':'Este documento no constituye autorización ni comprobante de desembolso.'}</p>
      <div className="documento-firmas"><span>Firma del solicitante</span><span>Firma de revisión / autorización</span></div>
    </BotonDocumento>
  </>;
}
