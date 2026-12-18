import {camposFotoFamilia,etiquetasFichaFamilia,ejemploFichaFamilia,fichaFamiliaPredeterminada,normalizarFichaFamilia} from '../../componentes/documentos/fichaFamiliaFormato';
import {revisarPlantilla,valoresEvidencia} from './revisionPlantilla';
import type {AvanceConFotografias} from '../../lib/api';
import BotonDocumento from '../../componentes/documentos/BotonDocumento';
import {PlantillaEvidencias} from '../../componentes/documentos/PlantillaEvidencias';
import {useEffect,useRef,useState,type DragEvent} from 'react';
import EstudioBloques from './EstudioBloques';
import BloqueFotografico from './BloqueFotografico';
import SelectorFotosStudio,{type FotoStudio} from './SelectorFotosStudio';
import {imprimirPruebaPlantilla} from './imprimirPruebaPlantilla';
import {listar,publicar,historial,type Formato,type Resultado,type Version,type Bloque,type Diseno} from './plantillasApi';
import type {ConfiguracionInstitucional} from './configuracionInstitucional';
import '../../estilos/modulos/configuracionInstitucional.css';
import '../../estilos/modulos/plantillasDocumentales.css';
const nombres:Record<string,string>={solicitud_pago:'Solicitud de pago',autorizacion_pago:'Autorización de pago',orden_desembolso:'Orden de desembolso',comprobante_desembolso:'Comprobante de desembolso',expediente_desembolso:'Expediente de desembolso',ficha_proyecto:'Ficha de proyecto',expediente_familia:'Ficha de presentación familiar',ficha_comunidad:'Ficha comunitaria',informe_evidencias:'Informe de evidencias',informe_donante:'Informe de donantes'};
const etiqueta=(s:string)=>s.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,c=>c.toUpperCase());
export default function EditorPlantillas({token,identidad,alVolver}:{token:string;identidad:ConfiguracionInstitucional;alVolver:()=>void}){
 const [datos,setDatos]=useState<Resultado|null>(null),[tipo,setTipo]=useState('solicitud_pago'),[borrador,setBorrador]=useState<Formato|null>(null),[version,setVersion]=useState(0),[error,setError]=useState(''),[mensaje,setMensaje]=useState(''),[ocupado,setOcupado]=useState(false),[versiones,setVersiones]=useState<Version[]>([]),[mas,setMas]=useState(false),[recarga,setRecarga]=useState(0);
 const [seleccion,setSeleccion]=useState(0);
 const hojaRef=useRef<HTMLElement|null>(null);
 const origenArrastre=useRef<number|null>(null);
 const [destinoArrastre,setDestinoArrastre]=useState<number|null>(null);
 const [avisoOrden,setAvisoOrden]=useState('');
 function terminarArrastre(){origenArrastre.current=null;setDestinoArrastre(null);}
 function reordenar(origen:number,destino:number){
  if(ocupado||soloVista||!borrador||origen===destino)return;
  const diseno:Diseno=borrador.diseno??{esquema:1,fuente:'Arial',papel:'A4',orientacion:'portrait',margen:15,bloques:borrador.campos.map((valor):Bloque=>({tipo:'campo',valor,ancho:2,alineacion:'left',tamano:11,negrita:false}))};
  if(!Number.isInteger(origen)||!Number.isInteger(destino)||origen<0||destino<0||origen>=diseno.bloques.length||destino>=diseno.bloques.length)return;
  const bloques=[...diseno.bloques];const [movido]=bloques.splice(origen,1);bloques.splice(destino,0,movido);
  setBorrador({...borrador,diseno:{...diseno,bloques},campos:bloques.filter(b=>b.tipo==='campo').map(b=>b.valor)});
  setSeleccion(destino);setMensaje('');setAvisoOrden('Elemento movido a la posición '+(destino+1)+'.');
 }
 function controlesArrastre(i:number){
  return {draggable:!ocupado&&!soloVista,'data-destino':destinoArrastre===i&&!soloVista,
   onDragStart:(ev:DragEvent<HTMLDivElement>)=>{if(ocupado||soloVista){ev.preventDefault();return;}origenArrastre.current=i;ev.dataTransfer.effectAllowed='move';ev.dataTransfer.setData('text/plain','semilla-bloque');},
   onDragOver:(ev:DragEvent<HTMLDivElement>)=>{if(origenArrastre.current===null||ocupado||soloVista)return;ev.preventDefault();ev.dataTransfer.dropEffect='move';setDestinoArrastre(i);},
   onDrop:(ev:DragEvent<HTMLDivElement>)=>{if(origenArrastre.current===null)return;ev.preventDefault();reordenar(origenArrastre.current,i);terminarArrastre();},
   onDragEnd:terminarArrastre};
 }

 const [panel,setPanel]=useState<'inicio'|'insertar'|'pagina'|'identidad'>('inicio');
 const [soloVista,setSoloVista]=useState(false);
 const [fotosStudio,setFotosStudio]=useState<FotoStudio[]>([]);
 const [avance,setAvance]=useState<AvanceConFotografias>();
 const evidencia=tipo==='informe_evidencias';
 const fichaFamiliar=tipo==='expediente_familia';
 const etiquetaCampo=(campo:string)=>fichaFamiliar?etiquetasFichaFamilia[campo]??etiqueta(campo):etiqueta(campo);
 const ejemploCampo=(campo:string)=>fichaFamiliar?ejemploFichaFamilia[campo]??'Sin registrar':valores?valores[campo]??'Sin registrar':'Dato de ejemplo';
 const valores=soloVista&&evidencia&&avance?valoresEvidencia(avance,fotosStudio.length):null;
 const errores=borrador&&datos?revisarPlantilla(borrador,datos.catalogo[tipo]?.obligatorios??[]):[];
 const cupos=(b:Bloque)=>b.tipo==='foto'?1:b.tipo==='galeria'?4:b.tipo==='comparativa'?2:0;
 const capacidad=Math.min(12,borrador?.diseno?.bloques.reduce((n,b)=>n+cupos(b),0)??0);
 const [ampliado,setAmpliado]=useState(true);
 const papel=borrador?.diseno?.papel??identidad.pdfPapel;
 const horizontal=(borrador?.diseno?.orientacion??identidad.pdfOrientacion)==='landscape';
 const [ancho,alto]=papel==='LETTER'?[216,279]:papel==='LEGAL'?[216,356]:[210,297];
 const proporcion=horizontal?alto/ancho:ancho/alto;
 const [baseBorrador,setBaseBorrador]=useState<Formato|null>(null);
 const modificado=JSON.stringify(borrador)!==JSON.stringify(baseBorrador);
 function elegir(d:Resultado,t:string){
  const v=d.plantillas.find(p=>p.tipo===t),c=d.catalogo[t];if(!c)return;
  terminarArrastre();setAvisoOrden('');setSeleccion(0);setSoloVista(false);setPanel('inicio');setTipo(t);setVersion(v?.version??0);const inicial=t==='expediente_familia'?(v?normalizarFichaFamilia(v.configuracion):fichaFamiliaPredeterminada(identidad.colorPrimario,identidad.pdfMostrarLogo,identidad.pdfMostrarLema)):v?.configuracion??{titulo:nombres[t]||etiqueta(t),campos:[...c.obligatorios,...c.opcionales],firmas:[],pie:'',color:identidad.colorPrimario,mostrarLogo:identidad.pdfMostrarLogo,mostrarLema:identidad.pdfMostrarLema};setBorrador(inicial);setBaseBorrador(inicial);setVersiones([]);setMas(false);setMensaje('');setError('');
 }
 useEffect(()=>{const c=new AbortController();setDatos(null);setError('');listar(token,c.signal).then(d=>{if(!c.signal.aborted){setDatos(d);elegir(d,Object.keys(d.catalogo)[0]);}}).catch(e=>{if(!c.signal.aborted)setError(e.message);});return()=>c.abort();},[token,recarga]);
 const cambiar=<K extends keyof Formato>(k:K,v:Formato[K])=>{setBorrador(b=>b?{...b,[k]:v}:b);setMensaje('');};
 async function guardar(){if(!borrador||ocupado||!datos)return;setOcupado(true);setError('');setMensaje('');try{const {plantilla}=await publicar(token,tipo,version,borrador);setVersion(plantilla.version);setBorrador(plantilla.configuracion);setBaseBorrador(plantilla.configuracion);setDatos({...datos,plantillas:[...datos.plantillas.filter(p=>p.tipo!==tipo),plantilla]});setVersiones([]);setMas(false);setMensaje('Versión '+plantilla.version+' publicada.');}catch(e){setError(e instanceof Error?e.message:'Error de publicación');}finally{setOcupado(false);}}
 async function verHistorial(continuar=false){setOcupado(true);setError('');try{const h=await historial(token,tipo,continuar?versiones[versiones.length-1].version:undefined);setVersiones(v=>continuar?[...v,...h.versiones]:h.versiones);setMas(h.hayMas);if(!h.versiones.length)setMensaje('No hay versiones publicadas.');}catch(e){setError(e instanceof Error?e.message:'Error de historial');}finally{setOcupado(false);}}
 return <section className={`config-institucional plantillas-pagina${ampliado?' estudio-ampliado':''}`} aria-labelledby="plantillas-titulo"><header className="config-institucional__header"><div><p className="config-institucional__eyebrow">Configuración / Documentos</p><h1 id="plantillas-titulo">Estudio documental</h1><p>Diseñá los documentos de tu organización y administrá sus versiones.</p></div><button type="button" disabled={ocupado} onClick={()=>{if(!modificado||window.confirm('¿Regresar sin publicar los cambios de la plantilla?'))alVolver();}}>← Volver a configuración</button><button type="button" className="estudio-ampliar" aria-pressed={ampliado} onClick={()=>setAmpliado(v=>!v)}>{ampliado?'Mostrar navegación':'Ampliar estudio'}</button></header><div className="config-institucional__panel plantillas-editor"><p>{fichaFamiliar?'Esta plantilla se aplica a Imprimir ficha resumida. El expediente completo no cambia.':'La vista previa usa datos de ejemplo; los formatos operativos compatibles usan la versión publicada.'}</p>
 {error&&<p role="alert">{error}</p>}{mensaje&&<p role="status">{mensaje}</p>}
 <button className="plantillas-editor__recargar" type="button" disabled={ocupado} onClick={()=>{if(!modificado||window.confirm('¿Recargar y descartar cambios sin publicar?'))setRecarga(v=>v+1);}}>Recargar catálogo</button>
 {!datos&&!error&&<p>Cargando plantillas…</p>}
 {datos&&borrador&&<><div className="plantillas-editor__toolbar"><div className="plantillas-editor__selector"><label>Documento<select disabled={ocupado} value={tipo} onChange={e=>{if(!modificado||window.confirm('¿Cambiar documento? Los cambios sin publicar se perderán.'))elegir(datos,e.target.value);}}>{Object.keys(datos.catalogo).map(t=><option key={t} value={t}>{nombres[t]||etiqueta(t)}</option>)}</select></label><p className="plantillas-editor__estado">{version?'Versión vigente: '+version:'Sin personalización publicada'}{modificado?' · Cambios sin publicar':''}</p></div>
 <div className="plantillas-editor__acciones"><button type="button" className="config-institucional__guardar" disabled={ocupado||errores.length>0} onClick={()=>void guardar()}>Publicar nueva versión</button><button type="button" disabled={ocupado} onClick={()=>void verHistorial()}>Consultar historial</button><button type="button" disabled={ocupado||soloVista} onClick={()=>{try{if(hojaRef.current)imprimirPruebaPlantilla(hojaRef.current,papel,horizontal,borrador.diseno?.margen??identidad.pdfMargenMm);}catch(e){setError(e instanceof Error?e.message:'No se pudo abrir la prueba.');}}}>Probar impresión / PDF</button>
 {evidencia&&<button type="button" disabled={ocupado} onClick={()=>setSoloVista(true)}>Validar con datos reales</button>}</div></div>
 {errores.length>0&&<ul role="alert">{errores.map(e=><li key={e}>{e}</li>)}</ul>}
 <div className="estudio-cinta"><nav className="estudio-pestanas" aria-label="Herramientas del documento">{([['inicio','Inicio'],['insertar','Insertar'],['pagina','Página'],['identidad','Identidad']] as const).map(([id,nombre])=><button type="button" key={id} aria-pressed={!soloVista&&panel===id} onClick={()=>{setSoloVista(false);setPanel(id);}}>{nombre}</button>)}<button type="button" aria-pressed={soloVista} onClick={()=>setSoloVista(v=>!v)}>Vista previa</button></nav>
 {!soloVista&&<fieldset className="estudio-herramientas" disabled={ocupado} aria-label="Herramientas de edición">
 {panel==='identidad'&&<div className="estudio-identidad">
 <label>Título<input maxLength={150} value={borrador.titulo} onChange={e=>cambiar('titulo',e.target.value)}/></label>
 <label>Color<input type="color" value={borrador.color} onChange={e=>cambiar('color',e.target.value)}/></label>
 <label className="config-institucional__check"><input type="checkbox" checked={borrador.mostrarLogo} onChange={e=>cambiar('mostrarLogo',e.target.checked)}/>Mostrar logo</label>
 <label className="config-institucional__check"><input type="checkbox" checked={borrador.mostrarLema} onChange={e=>cambiar('mostrarLema',e.target.checked)}/>Mostrar lema</label>
 
 <div className="estudio-firmas"><h3>Firmas</h3>{borrador.firmas.map((s,i)=><div className="plantillas-editor__campo" key={i}><input aria-label={'Firma '+(i+1)} maxLength={100} value={s} onChange={e=>cambiar('firmas',borrador.firmas.map((x,j)=>j===i?e.target.value:x))}/><button type="button" onClick={()=>cambiar('firmas',borrador.firmas.filter((_,j)=>j!==i))}>Quitar</button></div>)}
 <button type="button" disabled={borrador.firmas.length>=4} onClick={()=>cambiar('firmas',[...borrador.firmas,'Firma'])}>Agregar firma</button>
 </div><label>Pie de página<input maxLength={300} value={borrador.pie} onChange={e=>cambiar('pie',e.target.value)}/></label>
 </div>}{panel==='inicio'&&<EstudioBloques formato={borrador} catalogo={datos.catalogo[tipo]} etiqueta={etiquetaCampo} permitirFotosGenericas={!fichaFamiliar} onChange={v=>{setBorrador(v);setMensaje('');}} seleccion={seleccion} setSeleccion={setSeleccion} panel="propiedades"/>}{panel==='insertar'&&<EstudioBloques formato={borrador} catalogo={datos.catalogo[tipo]} etiqueta={etiquetaCampo} permitirFotosGenericas={!fichaFamiliar} onChange={v=>{setBorrador(v);setMensaje('');}} seleccion={seleccion} setSeleccion={setSeleccion} panel="insertar"/>}{panel==='pagina'&&<EstudioBloques formato={borrador} catalogo={datos.catalogo[tipo]} etiqueta={etiquetaCampo} permitirFotosGenericas={!fichaFamiliar} onChange={v=>{setBorrador(v);setMensaje('');}} seleccion={seleccion} setSeleccion={setSeleccion} panel="pagina"/>}</fieldset>}</div><div className={`plantillas-editor__preview${soloVista?' estudio-solo-vista':''}`}>{soloVista&&!fichaFamiliar&&(evidencia||capacidad>0)&&<SelectorFotosStudio onAvance={evidencia?setAvance:undefined} key={token+tipo} token={token} limite={capacidad} onFotos={setFotosStudio}/>}
 {valores&&<section className="estudio-selector-fotos">
   <strong>{errores.length?'Revisá los avisos antes de publicar':'Campos obligatorios completos'}</strong>
   <p>{valores.proyecto} · {valores.actividad} · {valores.fecha}</p>
   {capacidad>fotosStudio.length&&<p>Quedan {capacidad-fotosStudio.length} espacios de fotografía sin ocupar.</p>}
   <BotonDocumento titulo={borrador.titulo} formato={borrador} etiqueta="Revisar borrador / PDF" disabled={ocupado}>
    <p>Prueba de plantilla · Borrador sin publicar</p>
    <PlantillaEvidencias formato={borrador} valores={valores} fotos={fotosStudio}/>
   </BotonDocumento>
 </section>}<div className="estudio-cabecera-hoja"><h3>{soloVista?'Vista previa':'Documento editable'} <small>· {valores?'Avance validado':'Datos de ejemplo'}</small></h3><span>{papel==='LETTER'?'Carta':papel==='LEGAL'?'Legal':'A4'} · {horizontal?'Horizontal':'Vertical'}</span></div>{!soloVista&&<p className="estudio-ayuda-orden">Arrastrá un bloque sobre otro para cambiar su posición. En teléfono usá Subir/Bajar en Inicio; con teclado, Alt + flecha arriba/abajo.</p>}<span className="estudio-anuncio" role="status">{avisoOrden}</span><article ref={hojaRef} className="plantillas-editor__hoja" style={{borderTopColor:borrador.color,fontFamily:borrador.diseno?.fuente,aspectRatio:'auto',minHeight:`calc(min(100cqw, ${horizontal?960:760}px) / ${proporcion})`,maxWidth:horizontal?960:760,padding:`clamp(12px, ${(borrador.diseno?.margen??identidad.pdfMargenMm??15)/ (horizontal?alto:ancho)*100}cqw, 60px)`}}>{borrador.mostrarLogo&&identidad.logo&&<img src={identidad.logo} alt="Logo institucional"/>}<strong>{identidad.nombrePublico}</strong>{borrador.mostrarLema&&<small>{identidad.lema}</small>}<h3 style={{color:borrador.color}}>{borrador.titulo}</h3><div className="estudio-hoja-bloques">{borrador.diseno?borrador.diseno.bloques.map((b,i)=><div key={i} {...controlesArrastre(i)} role={soloVista?undefined:"button"} tabIndex={ocupado||soloVista?-1:0} aria-pressed={!soloVista&&seleccion===i} onClick={()=>{if(!ocupado&&!soloVista){setSeleccion(i);setPanel('inicio');}}} onKeyDown={ev=>{if(!ocupado&&!soloVista&&ev.altKey&&(ev.key==='ArrowUp'||ev.key==='ArrowDown')){ev.preventDefault();reordenar(i,i+(ev.key==='ArrowUp'?-1:1));return;}if(!ocupado&&!soloVista&&(ev.key==='Enter'||ev.key===' ')){ev.preventDefault();setSeleccion(i);setPanel('inicio');}}} style={{gridColumn:'span '+b.ancho,textAlign:b.alineacion,fontSize:b.tamano+'pt',fontWeight:b.negrita?700:400}}>{b.tipo==='campo'?<>{fichaFamiliar&&camposFotoFamilia.includes(b.valor)?<BloqueFotografico bloque={{...b,tipo:'foto',valor:etiquetaCampo(b.valor)}}/>:<><strong>{etiquetaCampo(b.valor)}</strong><div style={{whiteSpace:'pre-line'}}>{ejemploCampo(b.valor)}</div></>}</>:b.tipo==='texto'?b.valor:b.tipo==='separador'?<hr/>:<BloqueFotografico bloque={b} fotos={soloVista?fotosStudio.slice(borrador.diseno!.bloques.slice(0,i).reduce((n,x)=>n+cupos(x),0),borrador.diseno!.bloques.slice(0,i+1).reduce((n,x)=>n+cupos(x),0)):[]}/>}</div>):borrador.campos.map((c,i)=><div key={c} {...controlesArrastre(i)} role={soloVista?undefined:"button"} tabIndex={ocupado||soloVista?-1:0} aria-pressed={!soloVista&&seleccion===i} onClick={()=>{if(!ocupado&&!soloVista){setSeleccion(i);setPanel('inicio');}}} onKeyDown={ev=>{if(!ocupado&&!soloVista&&ev.altKey&&(ev.key==='ArrowUp'||ev.key==='ArrowDown')){ev.preventDefault();reordenar(i,i+(ev.key==='ArrowUp'?-1:1));return;}if(!ocupado&&!soloVista&&(ev.key==='Enter'||ev.key===' ')){ev.preventDefault();setSeleccion(i);setPanel('inicio');}}} style={{gridColumn:'span 2'}}>{fichaFamiliar&&camposFotoFamilia.includes(c)?<BloqueFotografico bloque={{tipo:'foto',valor:etiquetaCampo(c),ancho:2,tamano:10,alineacion:'left',negrita:false}}/>:<><strong>{etiquetaCampo(c)}</strong><div style={{whiteSpace:'pre-line'}}>{ejemploCampo(c)}</div></>}</div>)}</div><div className="plantillas-editor__firmas">{borrador.firmas.map((s,i)=><span key={i}>{s}</span>)}</div><footer>{borrador.pie}</footer></article></div>
 {versiones.map(v=><div className="plantillas-editor__campo" key={v.version}><span>V{v.version} · {v.configuracion.titulo} · {new Date(v.creadoEn).toLocaleString('es-HN')}</span><button type="button" disabled={ocupado} onClick={()=>{if(window.confirm('¿Cargar esta versión como borrador?')){setSeleccion(0);setBorrador(fichaFamiliar?normalizarFichaFamilia(v.configuracion):v.configuracion);}}}>Cargar como borrador</button></div>)}{mas&&<button type="button" disabled={ocupado} onClick={()=>void verHistorial(true)}>Más versiones</button>}</>}
 </div></section>;
}
