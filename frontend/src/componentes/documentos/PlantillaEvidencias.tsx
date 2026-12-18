import type {ReactNode} from 'react';
import type {Formato,Bloque} from './tiposPlantilla';
export {usePlantillaEvidencias} from './usePlantillaEvidencias';
const etiquetas:Record<string,string>={referencia:'Referencia',proyecto:'Proyecto',actividad:'Actividad',evidencias:'Evidencias',comunidad:'Comunidad',fecha:'Fecha',observaciones:'Observaciones'};
export function PlantillaEvidencias({formato,valores,fotos}:{formato:Formato;valores:Record<string,string>;fotos:{id:string;url:string;titulo:string;descripcion:string|null}[]}){
 const bloques:Bloque[]=formato.diseno?.bloques??formato.campos.map(valor=>({tipo:'campo',valor,ancho:2,alineacion:'left',tamano:11,negrita:false}));
 let cursor=0;
 function galeria(n:number,comparativa=false):ReactNode{const grupo=fotos.slice(cursor,cursor+n);cursor+=grupo.length;return grupo.length?<div className="documento-galeria" data-columnas={n===1?'1':'2'}>{grupo.map((f,i)=><figure key={f.id}><img src={f.url} alt={f.titulo}/><figcaption>{comparativa?(i===0?'Imagen 1 · ':'Imagen 2 · '):''}{f.titulo}{f.descripcion&&<p>{f.descripcion}</p>}</figcaption></figure>)}</div>:<p>Sin fotografía seleccionada para este espacio.</p>;}
 const contenido=bloques.map((b,i)=><div key={i} className="documento-bloque" style={{gridColumn:'span '+b.ancho,textAlign:b.alineacion,fontSize:b.tamano+'pt',fontWeight:b.negrita?'bold':'normal'}}>{b.tipo==='campo'?<><strong>{etiquetas[b.valor]??b.valor}</strong><p>{valores[b.valor]??'Sin registrar'}</p></>:b.tipo==='texto'?<p>{b.valor}</p>:b.tipo==='separador'?<hr/>:<><strong>{b.valor}</strong>{galeria(b.tipo==='foto'?1:b.tipo==='galeria'?4:2,b.tipo==='comparativa')}</>}</div>);
 return <><div className="documento-bloques">{contenido}</div>{cursor<fotos.length&&<><h3>Fotografías adicionales</h3>{galeria(fotos.length-cursor)}</>}</>;
}
