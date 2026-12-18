import {useEffect,useState} from 'react';
import type {Formato} from './tiposPlantilla';
type Publicada={version:number;configuracion:Formato};
export function usePlantillaEvidencias(token:string,activo:boolean){
 const [r,setR]=useState<{token:string;plantilla:Publicada|null}|null>(null),[error,setError]=useState(''),[revision,setRevision]=useState(0);
 useEffect(()=>{setR(null);setError('');if(!activo)return;const c=new AbortController();const api=(import.meta.env.VITE_API_URL||'http://localhost:3000/api')+'/configuracion-institucional/plantillas/informe_evidencias/publicada';fetch(api,{headers:{Authorization:'Bearer '+token},signal:c.signal,cache:'no-store'}).then(async res=>{if(!res.ok)throw Error('No se pudo consultar la plantilla publicada.');return await res.json() as {plantilla:Publicada|null};}).then(d=>{if(!c.signal.aborted)setR({token,plantilla:d.plantilla});}).catch(e=>{if(!c.signal.aborted)setError(e.message);});return()=>c.abort();},[token,activo,revision]);
 return {plantilla:r?.token===token?r.plantilla:null,listo:activo&&r?.token===token,error,recargar:()=>{setR(null);setRevision(n=>n+1);}};
}
