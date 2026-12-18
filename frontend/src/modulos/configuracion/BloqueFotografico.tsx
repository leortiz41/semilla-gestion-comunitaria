import type {Bloque} from './plantillasApi';
import type {FotoStudio} from './SelectorFotosStudio';
export default function BloqueFotografico({bloque,fotos=[]}:{bloque:Bloque;fotos?:FotoStudio[]}){
 const etiquetas=bloque.tipo==='comparativa'?['Antes','Después']:bloque.tipo==='galeria'?['Evidencia 1','Evidencia 2','Evidencia 3','Evidencia 4']:['Fotografía'];
 return <section className="estudio-fotografico"><strong>{bloque.valor}</strong><div className="estudio-fotografico__grid" data-columnas={etiquetas.length===1?1:2}>{etiquetas.map((e,i)=><figure key={e}><div className="estudio-fotografico__marco">{fotos[i]?<img src={fotos[i].url} alt={fotos[i].titulo}/>:<><svg aria-hidden="true" viewBox="0 0 80 48" width="64" height="40" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="2" width="76" height="44" rx="4"/><circle cx="56" cy="14" r="5"/><path d="M4 40l21-23 15 15 10-9 26 19"/></svg><span>Imagen pendiente</span></>}</div><figcaption>{e}{fotos[i]?' · '+fotos[i].titulo:''}</figcaption></figure>)}</div><small>{fotos.length?'Vista temporal · evidencia seleccionada':'Espacio de plantilla · sin evidencia real'}</small></section>;
}
