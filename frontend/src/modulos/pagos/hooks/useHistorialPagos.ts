import {useEffect,useState} from 'react';
import {solicitarPagos} from '../servicios/pagos.api';
import type {Abono} from '../tipos/pagos.types';
type Resultado={pagos:Abono[];total:number;registrado:number;confirmado:number;pagina:number;limite:number;paginas:number};
export function useHistorialPagos(token:string){
 const [busqueda,setBusqueda]=useState(''),[estado,setEstado]=useState(''),[desde,setDesde]=useState(''),[hasta,setHasta]=useState(''),[pagina,setPagina]=useState(1);
 const [resultado,setResultado]=useState<Resultado|null>(null),[error,setError]=useState(''),[cargando,setCargando]=useState(true),[version,setVersion]=useState(0);
 const fechasInvalidas=!!(desde&&hasta&&desde>hasta);
 useEffect(()=>{
  const c=new AbortController();setResultado(null);setError('');
  if(fechasInvalidas){setCargando(false);return;}
  setCargando(true);
  const q=new URLSearchParams({busqueda,estado,desde,hasta,pagina:String(pagina),limite:'20'});
  solicitarPagos<Resultado>(token,'/historial?'+q.toString(),{signal:c.signal}).then(r=>{
   if(c.signal.aborted)return;
   if(r.pagina>r.paginas){setPagina(r.paginas);return;}
   setResultado(r);
  }).catch(e=>{if(!c.signal.aborted)setError(e instanceof Error?e.message:'No se pudo consultar el historial.');}).finally(()=>{if(!c.signal.aborted)setCargando(false);});
  return()=>c.abort();
 },[token,busqueda,estado,desde,hasta,pagina,fechasInvalidas,version]);
 function cambiarBusqueda(v:string){setPagina(1);setBusqueda(v);}
 function cambiarEstado(v:string){setPagina(1);setEstado(v);}
 function cambiarDesde(v:string){setPagina(1);setDesde(v);}
 function cambiarHasta(v:string){setPagina(1);setHasta(v);}
 function limpiar(){setPagina(1);setBusqueda('');setEstado('');setDesde('');setHasta('');}
 return {busqueda,estado,desde,hasta,pagina,setPagina,resultado,error,cargando,fechasInvalidas,cambiarBusqueda,cambiarEstado,cambiarDesde,cambiarHasta,limpiar,recargar:()=>setVersion(v=>v+1)};
}
