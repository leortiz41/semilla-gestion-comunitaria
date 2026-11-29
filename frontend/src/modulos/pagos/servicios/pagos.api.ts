const API=import.meta.env.VITE_API_URL||'http://localhost:3000/api';
export async function solicitarApi<T>(token:string,ruta:string,opciones:RequestInit={},mensaje='No se pudo completar la operación.'):Promise<T>{
 const headers=new Headers(opciones.headers);
 headers.set('Authorization','Bearer '+token);
 if(!headers.has('Content-Type'))headers.set('Content-Type','application/json');
 const r=await fetch(API+ruta,{...opciones,headers,cache:'no-store'});
 if(!r.ok){const e=await r.json().catch(()=>({})) as {message?:string};throw Error(e.message||mensaje);}
 return r.status===204?undefined as T:r.json() as Promise<T>;
}
export function solicitarPagos<T>(token:string,ruta:string,opciones:RequestInit={}):Promise<T>{return solicitarApi<T>(token,'/pagos'+ruta,opciones,'No se completó la operación.');}
export function solicitarRevision<T>(token:string,ruta:string,opciones:RequestInit={}):Promise<T>{return solicitarApi<T>(token,'/pagos'+ruta,opciones,'No se pudo completar la revisión.');}
export function solicitarContratos<T>(token:string,ruta:string,opciones:RequestInit={}):Promise<T>{return solicitarApi<T>(token,'/pagos/gestor-contratos'+ruta,opciones);}
