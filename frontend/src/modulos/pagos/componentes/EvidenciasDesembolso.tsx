import BotonAccion from './BotonAccion';
import {useRef,useState} from 'react';
import {useEvidenciasPago} from '../hooks/useEvidenciasPago';
const tipos=[['RECIBO_FIRMADO','Recibo firmado'],['COMPROBANTE_TRANSFERENCIA','Comprobante de transferencia'],['ENTREGA_CHEQUE','Constancia de entrega del cheque'],['COBRO_CHEQUE','Constancia de cobro del cheque'],['OTRO','Otro respaldo documental']];
export default function EvidenciasDesembolso({token,pagoId,editable,onCerrar}:{token:string;pagoId:string;editable:boolean;onCerrar:()=>void}){
 const e=useEvidenciasPago(token,pagoId),[tipo,setTipo]=useState('RECIBO_FIRMADO'),[archivo,setArchivo]=useState<File|null>(null),input=useRef<HTMLInputElement>(null);
 return <section className="pagos-flujo__formulario pagos-evidencias" aria-label="Expediente documental del desembolso">
 <h3>Documentos del desembolso</h3><p className="pagos-nota">Los archivos se guardan de forma privada. Adjuntar un documento no confirma la entrega del dinero.</p>
 {e.error&&<p role="alert" className="pagos-error">{e.error}</p>}{e.mensaje&&<p role="status" className="pagos-aviso">{e.mensaje}</p>}
 {editable&&<form onSubmit={async ev=>{ev.preventDefault();if(archivo&&await e.subir(tipo,archivo)){setArchivo(null);if(input.current)input.current.value='';}}}>
 <label>Tipo de documento<select value={tipo} onChange={ev=>setTipo(ev.target.value)} disabled={e.ocupado}>{tipos.map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label>
 <label>Archivo (PDF, JPG o PNG; máximo 10 MB)<input ref={input} required type="file" accept="application/pdf,image/jpeg,image/png" disabled={e.ocupado} onChange={ev=>setArchivo(ev.target.files?.[0]||null)}/></label>
 <div className="pagos-flujo__acciones"><button type="submit" disabled={!archivo||e.ocupado}>{e.ocupado?'Procesando…':'Adjuntar evidencia'}</button></div></form>}
 {e.cargando?<p role="status">Consultando documentos…</p>:e.evidencias.length?<ul className="pagos-evidencias__lista">{e.evidencias.map(doc=><li key={doc.id}><div><strong>{tipos.find(([v])=>v===doc.tipo)?.[1]||doc.tipo}</strong><small>{new Date(doc.creadoEn).toLocaleString('es-HN',{timeZone:'America/Tegucigalpa'})} · {Math.ceil(doc.tamano/1024)} KB</small></div><div className="pagos-evidencias__acciones"><BotonAccion accion="descargar" etiqueta="Descargar" disabled={e.ocupado} onClick={()=>void e.descargar(doc)}/>{editable&&<BotonAccion accion="eliminar" etiqueta="Eliminar" disabled={e.ocupado} onClick={()=>{if(window.confirm("¿Eliminar este documento de respaldo? Esta acción no se puede deshacer."))void e.eliminar(doc);}}/>}</div></li>)}</ul>:<p>No hay documentos adjuntos.</p>}
 <div className="pagos-flujo__acciones"><button type="button" disabled={e.ocupado} onClick={onCerrar}>Cerrar documentos</button></div></section>;
}
