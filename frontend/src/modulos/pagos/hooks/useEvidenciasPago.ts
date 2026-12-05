import {useEffect,useState,useRef} from 'react';
import {listarEvidenciasPago,subirEvidenciaPago,descargarEvidenciaPago,eliminarEvidenciaPago,type EvidenciaPago} from '../servicios/pagos.api';
export function useEvidenciasPago(token:string,pagoId:string){
 const [evidencias,setEvidencias]=useState<EvidenciaPago[]>([]),[cargando,setCargando]=useState(true),[error,setError]=useState(''),[mensaje,setMensaje]=useState(''),[ocupado,setOcupado]=useState(false),[version,setVersion]=useState(0);
 const bloqueo=useRef(false);
 useEffect(()=>{const c=new AbortController();setCargando(true);setEvidencias([]);setError('');
 listarEvidenciasPago(token,pagoId,c.signal).then(r=>{if(!c.signal.aborted)setEvidencias(r.evidencias)}).catch(e=>{if(!c.signal.aborted)setError(e instanceof Error?e.message:'No se pudieron cargar los documentos.');}).finally(()=>{if(!c.signal.aborted)setCargando(false)});
 return()=>c.abort();},[token,pagoId,version]);
 async function subir(tipo:string,archivo:File){
 if(bloqueo.current)return false;
 if(!['application/pdf','image/jpeg','image/png'].includes(archivo.type)||!archivo.size||archivo.size>10*1024*1024){setError('Seleccioná un PDF, JPG o PNG de hasta 10 MB.');return false;}
 bloqueo.current=true;setOcupado(true);setError('');setMensaje('');
 try{await subirEvidenciaPago(token,pagoId,tipo,archivo);setMensaje('Evidencia registrada correctamente.');setVersion(v=>v+1);return true;}
 catch(e){setError(e instanceof Error?e.message:'No se pudo guardar el documento.');return false;}finally{bloqueo.current=false;setOcupado(false);}
 }
 async function descargar(e:EvidenciaPago){if(bloqueo.current)return;bloqueo.current=true;setOcupado(true);setError('');try{await descargarEvidenciaPago(token,pagoId,e);}catch(err){setError(err instanceof Error?err.message:'No se pudo descargar el documento.');}finally{bloqueo.current=false;setOcupado(false);}}
 async function eliminar(doc:EvidenciaPago){
 if(bloqueo.current)return;
 bloqueo.current=true;setOcupado(true);setError('');setMensaje('');
 try{
 const r=await eliminarEvidenciaPago(token,pagoId,doc.id);
 setEvidencias(actual=>actual.filter(x=>x.id!==doc.id));
 setMensaje(r.limpiezaPendiente?'Evidencia retirada. La limpieza del archivo en R2 queda pendiente.':'Evidencia eliminada correctamente.');
 setVersion(v=>v+1);
 }catch(e){setError(e instanceof Error?e.message:'No se pudo eliminar el documento.');}finally{bloqueo.current=false;setOcupado(false);}
 }
 return {evidencias,cargando,error,mensaje,ocupado,subir,descargar,eliminar};
}
