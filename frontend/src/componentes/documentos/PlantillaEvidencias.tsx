import {useEffect,useState,type ReactNode} from 'react';
import type {Formato,Bloque} from './tiposPlantilla';
type Publicada={version:number;configuracion:Formato};
export function usePlantillaEvidencias(token:string,activo:boolean){
 const [r,setR]=useState<{token:string;plantilla:Publicada|null}|null>(null),[error,setError]=useState(''),[revision,setRevision]=useState(0);
 useEffect(()=>{setR(null);setError('');if(!activo)return;const c=new AbortController();const api=(import.meta.env.VITE_API_URL||'http://localhost:3000/api')+'/configuracion-institucional/plantillas/informe_evidencias/publicada';fetch(api,{headers:{Authorization:'Bearer '+token},signal:c.signal,cache:'no-store'}).then(async res=>{if(!res.ok)throw Error('No se pudo consultar la plantilla publicada.');return await res.json() as {plantilla:Publicada|null};}).then(d=>{if(!c.signal.aborted)setR({token,plantilla:d.plantilla});}).catch(e=>{if(!c.signal.aborted)setError(e.message);});return()=>c.abort();},[token,activo,revision]);
 return {plantilla:r?.token===token?r.plantilla:null,listo:activo&&r?.token===token,error,recargar:()=>{setR(null);setRevision(n=>n+1);}};
}
const etiquetas:Record<string,string>={referencia:'Referencia',proyecto:'Proyecto',actividad:'Actividad',evidencias:'Evidencias',comunidad:'Comunidad',fecha:'Fecha',observaciones:'Observaciones'};
export function PlantillaEvidencias({formato,valores,fotos}:{formato:Formato;valores:Record<string,string>;fotos:{id:string;url:string;titulo:string;descripcion:string|null}[]}){
 const bloques:Bloque[]=formato.diseno?.bloques??formato.campos.map(valor=>({tipo:'campo',valor,ancho:2,alineacion:'left',tamano:11,negrita:false}));
 let cursor=0;
 function galeria(n:number,comparativa=false):ReactNode{const grupo=fotos.slice(cursor,cursor+n);cursor+=grupo.length;return grupo.length?<div className="documento-galeria" data-columnas={n===1?'1':'2'}>{grupo.map((f,i)=><figure key={f.id}><img src={f.url} alt={f.titulo}/><figcaption>{comparativa?(i===0?'Imagen 1 · ':'Imagen 2 · '):''}{f.titulo}{f.descripcion&&<p>{f.descripcion}</p>}</figcaption></figure>)}</div>:<p>Sin fotografía seleccionada para este espacio.</p>;}
 const contenido=bloques.map((b,i)=><div key={i} className="documento-bloque" style={{gridColumn:'span '+b.ancho,textAlign:b.alineacion,fontSize:b.tamano+'pt',fontWeight:b.negrita?'bold':'normal'}}>{b.tipo==='campo'?<><strong>{etiquetas[b.valor]??b.valor}</strong><p>{valores[b.valor]??'Sin registrar'}</p></>:b.tipo==='texto'?<p>{b.valor}</p>:b.tipo==='separador'?<hr/>:<><strong>{b.valor}</strong>{galeria(b.tipo==='foto'?1:b.tipo==='galeria'?4:2,b.tipo==='comparativa')}</>}</div>);
 return <><div className="documento-bloques">{contenido}</div>{cursor<fotos.length&&<><h3>Fotografías adicionales</h3>{galeria(fotos.length-cursor)}</>}</>;
}
