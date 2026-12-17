import {useEffect,useState,type FormEvent} from 'react';
import {solicitarPagos as api} from '../servicios/pagos.api';
import type {Opciones,Resumen} from '../tipos/pagos.types';
import {saldo} from '../utilidades/formatoFinanciero';
export const filtrosSolicitud = [
 ['TODAS','Todas'], ['SOLICITADA','Pendientes'], ['APROBADA','Aprobadas'],
 ['RECHAZADA','Rechazadas'], ['PAGADA','Pagadas'], ['CANCELADA','Canceladas'],
] as const;
export type FiltrosSolicitudes = {
 estado: typeof filtrosSolicitud[number][0];
 campo: 'todos'|'beneficiario'|'proyecto'|'solicitante'|'concepto';
 texto: string;
};
export const filtrosIniciales: FiltrosSolicitudes = {estado:'TODAS',campo:'todos',texto:''};

export function useFlujoPagos(token:string,onActualizar:()=>void){
 const [opciones,setOpciones]=useState<Opciones|null>(null);
 const [resumen,setResumen]=useState<Resumen|null>(null);
 const [cargando,setCargando]=useState(true);
 const [error,setError]=useState('');
 const [mensaje,setMensaje]=useState('');
 const [guardando,setGuardando]=useState(false);
 const [version,setVersion]=useState(0);
 const [formulario,setFormulario]=useState<'contrato'|'solicitud'|'abono'|null>(null);
 const [contrato,setContrato]=useState({proyectoId:'',primerNombre:'',primerApellido:'',cargo:'',tipoContrato:'Por obra',valorContrato:''});
 const [filtroSolicitud,setFiltroSolicitud]=useState(filtrosIniciales);
 const [solicitud,setSolicitud]=useState({proyectoId:'',destinatarioTipo:'PROVEEDOR',destinatarioId:'',concepto:'',monto:''});
 const [abono,setAbono]=useState({solicitudId:'',monto:'',metodo:'TRANSFERENCIA',referencia:''});
 useEffect(()=>{
  let vigente=true;setCargando(true);
  Promise.all([api<Opciones>(token,'/opciones'),api<Resumen>(token,'/resumen')])
   .then(([o,r])=>{if(!vigente)return;setOpciones(o);setResumen(r);})
   .catch((e:Error)=>{if(vigente)setError(e.message);})
   .finally(()=>{if(vigente)setCargando(false);});
  return()=>{vigente=false;};
 },[token,version]);
 async function ejecutar(ruta:string,body:object,exito:string){
  if(guardando)return false;setGuardando(true);setError('');setMensaje('');
  try{await api(token,ruta,{method:'POST',body:JSON.stringify(body)});
   setMensaje(exito);setVersion(n=>n+1);onActualizar();return true;
  }catch(e){setError(e instanceof Error?e.message:'La operación no pudo completarse.');return false;}
  finally{setGuardando(false);}
 }
 async function enviarContrato(e:FormEvent){e.preventDefault();
  if(!contrato.proyectoId){setError('Seleccioná un proyecto de la lista.');return;}
  const ok=await ejecutar('/contratos',{...contrato,valorContrato:Number(contrato.valorContrato)},'Contratación registrada y asociada al proyecto.');
  if(ok)setFormulario(null);
 }
 async function enviarSolicitud(e:FormEvent){e.preventDefault();
  if(!solicitud.proyectoId||!solicitud.destinatarioId){
   setError('Seleccioná un proyecto y un beneficiario de los resultados de búsqueda.');return;
  }
  const ok=await ejecutar('/solicitudes',{...solicitud,monto:Number(solicitud.monto)},'Solicitud registrada. Pendiente de revisión por COORDINADOR o ADMINISTRADOR.');
  if(ok){
   setFiltroSolicitud({...filtrosIniciales,estado:'SOLICITADA'});
   setFormulario(null);
  }
 }
 async function enviarAbono(e:FormEvent){e.preventDefault();
  if(!abono.solicitudId){setError('Seleccioná una solicitud aprobada de la lista.');return;}
  const seleccion=resumen?.solicitudes.find(s=>s.id===abono.solicitudId);
  if(!seleccion||seleccion.estado!=='APROBADA'||!Number.isFinite(Number(abono.monto))||Number(abono.monto)<=0||Number(abono.monto)>saldo(seleccion)){setError('El monto debe ser positivo y no superar el saldo disponible.');return;}
  const ok=await ejecutar(`/solicitudes/${abono.solicitudId}/abonos`,{
   monto:Number(abono.monto),metodo:abono.metodo,referencia:abono.referencia,
  },'Abono registrado. Aún requiere confirmación documentada.');
  if(ok)setFormulario(null);
 }
 const destinatarios=solicitud.destinatarioTipo==='PROVEEDOR'?
  opciones?.proveedores||[]:(opciones?.personal||[]).filter(p=>p.proyectoId===solicitud.proyectoId)
   .map(p=>({id:p.id,nombre:`${p.nombre} · ${p.cargo}`}));

 return {filtroSolicitud,setFiltroSolicitud,opciones,resumen,cargando,error,mensaje,guardando,formulario,setFormulario,contrato,setContrato,solicitud,setSolicitud,abono,setAbono,ejecutar,enviarContrato,enviarSolicitud,enviarAbono,destinatarios};
}
