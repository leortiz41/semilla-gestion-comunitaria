import { fetchConSesion } from '../../infraestructura/autenticacion/clienteSesion';
import type {Formato} from '../../componentes/documentos/tiposPlantilla';
export type {Bloque,Diseno,Formato} from '../../componentes/documentos/tiposPlantilla';
export type Version={tipo:string;version:number;configuracion:Formato;autorId:string;creadoEn:string};
export type Catalogo=Record<string,{obligatorios:string[];opcionales:string[]}>;
export type Resultado={catalogo:Catalogo;plantillas:Version[]};
const API=(import.meta.env.VITE_API_URL||'http://localhost:3000/api')+'/configuracion-institucional/plantillas';
async function pedir<T>(token:string,ruta='',init:RequestInit={}):Promise<T>{
 const r=await fetchConSesion(API+ruta,{...init,cache:'no-store',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'}});
 const j=await r.json();
 if(!r.ok)throw Error(j.message||'No se pudo completar la operación.');
 return j as T;
}
export const listar=(token:string,signal?:AbortSignal)=>pedir<Resultado>(token,'',{signal});
export const publicar=(token:string,tipo:string,versionEsperada:number,configuracion:Formato)=>pedir<{plantilla:Version}>(token,'/'+encodeURIComponent(tipo),{method:'PUT',body:JSON.stringify({versionEsperada,configuracion})});
export const historial=(token:string,tipo:string,antes=2147483647)=>pedir<{versiones:Version[];hayMas:boolean}>(token,'/'+encodeURIComponent(tipo)+'/historial?antes='+antes);
