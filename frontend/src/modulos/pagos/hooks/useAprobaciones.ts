import {useEffect,useMemo,useState} from 'react';
import {solicitarRevision as solicitar} from '../servicios/pagos.api';
import type {Solicitud} from '../tipos/pagos.types';
export type Vista='pendientes'|'aprobadas'|'rechazadas'|'historial';
const estados:Record<Vista,string[]>={
 pendientes:['SOLICITADA'],aprobadas:['APROBADA'],rechazadas:['RECHAZADA'],
 historial:['SOLICITADA','APROBADA','RECHAZADA','PAGADA','CANCELADA'],
};

export function useAprobaciones(token:string,onActualizar:()=>void){
 const [vista,setVista]=useState<Vista>('pendientes');
 const [solicitudes,setSolicitudes]=useState<Solicitud[]>([]);
 const [motivos,setMotivos]=useState<Record<string,string>>({});
 const [error,setError]=useState('');
 const [errorRevision,setErrorRevision]=useState<{id:string;mensaje:string}|null>(null);
 const [mensaje,setMensaje]=useState('');
 const [busqueda,setBusqueda]=useState('');
 const [cargando,setCargando]=useState(true);
 const [procesando,setProcesando]=useState<string|null>(null);
 const [revision,setRevision]=useState(0);
 useEffect(()=>{
  let vigente=true;setCargando(true);setError('');
  solicitar<{solicitudes:Solicitud[]}>(token,'/resumen')
   .then(r=>{if(vigente)setSolicitudes(r.solicitudes);})
   .catch((e:Error)=>{if(vigente)setError(e.message);})
   .finally(()=>{if(vigente)setCargando(false);});
  return()=>{vigente=false;};
 },[token,revision]);
 const conteos=useMemo(()=>Object.fromEntries(
  (Object.keys(estados) as Vista[]).map(v=>[v,solicitudes.filter(s=>estados[v].includes(s.estado)).length])
 ) as Record<Vista,number>,[solicitudes]);
 const visibles=useMemo(()=>solicitudes.filter(s=>
  estados[vista].includes(s.estado)&&
  [s.proyecto,s.concepto,s.proveedor||'',s.contratado||'',s.solicitante||'']
   .join(' ').toLocaleLowerCase('es').includes(busqueda.trim().toLocaleLowerCase('es'))
 ),[solicitudes,vista,busqueda]);
 async function revisar(s:Solicitud,estado:'APROBADA'|'RECHAZADA'){
  const motivo=motivos[s.id]?.trim()||'';
  if(procesando||s.estado!=='SOLICITADA'||(estado==='RECHAZADA'&&!motivo))return;
  if(!window.confirm(estado==='APROBADA'?
   '¿Confirmás que revisaste el presupuesto y deseás aprobar esta solicitud?':
   '¿Confirmás que deseás rechazar esta solicitud con el motivo indicado?'))return;
  setProcesando(s.id);setErrorRevision(null);setMensaje('');
  try{
   await solicitar(token,`/solicitudes/${s.id}/revisar`,{
    method:'POST',body:JSON.stringify({estado,motivo}),
   });
   setMensaje(estado==='APROBADA'?'Solicitud aprobada.':'Solicitud rechazada con motivo.');
   setRevision(n=>n+1);onActualizar();
  }catch(e){setErrorRevision({id:s.id,mensaje:e instanceof Error?e.message:'No se pudo revisar la solicitud.'});}
  finally{setProcesando(null);}
 }

 return {vista,setVista,motivos,setMotivos,error,errorRevision,limpiarErrorRevision:()=>setErrorRevision(null),mensaje,busqueda,setBusqueda,cargando,procesando,conteos,visibles,revisar};
}
