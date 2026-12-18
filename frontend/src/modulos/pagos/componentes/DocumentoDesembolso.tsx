import BotonDocumento from '../../../componentes/documentos/BotonDocumento';
import type {Abono} from '../tipos/pagos.types';
import {dinero,fechaSolicitud} from '../utilidades/formatoFinanciero';

export function BotonDesembolso({pago,disabled}:{pago:Abono;disabled?:boolean}){
 if(!['REGISTRADO','CONFIRMADO'].includes(pago.estado))return null;
 const confirmado=pago.estado==='CONFIRMADO';
 return <BotonDocumento titulo={confirmado?'Comprobante de desembolso confirmado':'Orden de desembolso registrado'} etiqueta={confirmado?'Imprimir comprobante':'Imprimir orden de desembolso'} disabled={disabled}><DatosDesembolso pago={pago}/></BotonDocumento>;
}

export function DatosDesembolso({pago:p}:{pago:Abono}){
 return <><p><strong>Estado: {p.estado}</strong></p><dl className="documento-datos">
 <dt>Referencia del desembolso</dt><dd>{p.id}</dd><dt>Solicitud asociada</dt><dd>{p.solicitudId}</dd>
 <dt>Proyecto</dt><dd>{p.proyecto}</dd><dt>Monto registrado</dt><dd>{dinero(p.monto)}</dd>
 <dt>Fecha de registro</dt><dd>{fechaSolicitud(p.fecha)}</dd><dt>Método</dt><dd>{p.metodo||'Sin registrar'}</dd>
 <dt>Fecha de entrega</dt><dd>{p.estado==='CONFIRMADO'&&p.fechaEntrega?fechaSolicitud(p.fechaEntrega):'—'}</dd>
 <dt>Receptor</dt><dd>{p.estado==='CONFIRMADO'?p.receptor||'Sin registrar':'—'}</dd>
 <dt>Confirmación</dt><dd>{p.estado==='CONFIRMADO'?(p.autoconfirmado?'Autoconfirmado':'Confirmado en el sistema'):'No confirmado'}</dd></dl>
 <p>{p.estado==='CONFIRMADO'?'Constancia del registro de confirmación en SEMILLA. No sustituye el recibo firmado ni el comprobante bancario.':p.estado==='REGISTRADO'?'Pendiente de confirmación. No acredita entrega de dinero.':'Movimiento sin validez como comprobante de entrega.'}</p>
 {p.estado==='CONFIRMADO'&&<div className="documento-firmas"><span>Firma de quien entrega</span><span>Firma de quien recibe</span></div>}</>;
}
