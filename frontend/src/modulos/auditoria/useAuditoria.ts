import {useEffect,useState} from 'react';
import * as api from './auditoria.api';
export const filtrosVacios:api.FiltrosAuditoria={desde:'',hasta:'',usuario:'',accion:'',entidad:''};
export function useAuditoria(token?:string){
 const [filtros,setFiltros]=useState(filtrosVacios),[aplicados,setAplicados]=useState(filtrosVacios),[pagina,setPagina]=useState(1),[version,setVersion]=useState(0);
 const [resumen,setResumen]=useState<api.ResumenAuditoria|null>(null),[eventos,setEventos]=useState<api.EventosAuditoria|null>(null),[error,setError]=useState(''),[cargando,setCargando]=useState(true);
 useEffect(()=>{setResumen(null);if(!token)return;const c=new AbortController();api.resumen(token,c.signal).then(v=>{if(!c.signal.aborted)setResumen(v)}).catch(e=>{if(!c.signal.aborted)setError(String(e.message))});return()=>c.abort();},[token,version]);
 useEffect(()=>{setEventos(null);if(!token){setCargando(false);return;}const c=new AbortController();setCargando(true);setError('');api.eventos(token,aplicados,pagina,c.signal).then(v=>{if(!c.signal.aborted)setEventos(v)}).catch(e=>{if(!c.signal.aborted)setError(String(e.message))}).finally(()=>{if(!c.signal.aborted)setCargando(false)});return()=>c.abort();},[token,aplicados,pagina,version]);
 return {filtros,setFiltros,aplicados,pagina,setPagina,resumen,eventos,error,cargando,aplicar:()=>{setPagina(1);setAplicados({...filtros})},limpiar:()=>{setFiltros(filtrosVacios);setAplicados({...filtrosVacios});setPagina(1)},actualizar:()=>setVersion(v=>v+1)};
}
