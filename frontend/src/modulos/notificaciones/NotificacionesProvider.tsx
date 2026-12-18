import {createContext,useContext,useEffect,useRef,useState,useCallback,type ReactNode} from 'react';
import {obtenerBandejaInterna,leerNotificacionInterna,leerTodasNotificacionesInternas} from '../../lib/api';
type Datos=Awaited<ReturnType<typeof obtenerBandejaInterna>>;
type Estado={datos:Datos|null;error:string;ocupado:boolean;actualizar:()=>void;marcar:(id?:string)=>Promise<void>};
const Contexto=createContext<Estado|null>(null);
export function useNotificacionesInternas(){const c=useContext(Contexto);if(!c)throw new Error('Proveedor de notificaciones requerido');return c;}
export default function NotificacionesProvider({token,children}:{token:string|null;children:ReactNode}){
 const [datos,setDatos]=useState<Datos|null>(null);
 const [error,setError]=useState('');
 const [ocupado,setOcupado]=useState(false);
 const estado=useRef({generacion:0,consulta:false,lectura:false});
 const consultar=useCallback(async()=>{
  const e=estado.current;if(!token||e.consulta||e.lectura)return;
  const g=e.generacion;e.consulta=true;
  try{const r=await obtenerBandejaInterna(token);if(g===e.generacion){setDatos(r);setError('');}}
  catch{if(g===e.generacion)setError('No se pudo consultar la bandeja.');}
  finally{if(g===e.generacion)e.consulta=false;}
 },[token]);
 useEffect(()=>{
  const e=estado.current;e.generacion++;e.consulta=false;e.lectura=false;setDatos(null);setError('');setOcupado(false);
  void consultar();
  const actualizar=()=>{if(document.visibilityState==='visible')void consultar();};
  const timer=window.setInterval(actualizar,30000);
  document.addEventListener('visibilitychange',actualizar);
  return()=>{e.generacion++;window.clearInterval(timer);document.removeEventListener('visibilitychange',actualizar);};
 },[consultar]);
 const marcar=useCallback(async(id?:string)=>{
  const e=estado.current;if(!token||e.lectura)return;
  const g=++e.generacion;e.consulta=false;e.lectura=true;setOcupado(true);
  try{if(id)await leerNotificacionInterna(token,id);else await leerTodasNotificacionesInternas(token);
   if(g===e.generacion){e.lectura=false;await consultar();}
  }catch{if(g===e.generacion)setError('No se pudo actualizar el estado de lectura.');}
  finally{if(g===e.generacion){e.lectura=false;setOcupado(false);}}
 },[token,consultar]);
 return <Contexto.Provider value={{datos,error,ocupado,actualizar:()=>void consultar(),marcar}}>{children}</Contexto.Provider>;
}
