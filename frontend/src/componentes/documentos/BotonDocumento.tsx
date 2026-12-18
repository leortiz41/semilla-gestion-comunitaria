import Boton from '../../shared/componentes/boton/Boton';
import {useImpresion} from './useImpresion';
import PortadaInforme,{type Portada} from './PortadaInforme';
import type {Captura} from './vistaImpresion';
import type {Formato} from './tiposPlantilla';
import type {ReactNode} from 'react';
import '../../estilos/componentes/botonDocumento.css';

export default function BotonDocumento({titulo,etiqueta,disabled,children,formato,version,portada,onVista,preparar,alPrepararVista}:{preparar?:()=>Promise<void>;alPrepararVista?:()=>void;portada?:Portada;onVista?:(captura:Captura)=>void;titulo:string;etiqueta:string;disabled?:boolean;children:ReactNode;formato?:Formato;version?:number}){
 const {identidad, contenido, emitido, error, imprimir, preparando}=useImpresion(titulo,formato,onVista,preparar);
 return <><Boton variante="documental" type="button" className="secondary-button boton-documento" ocupado={preparando} disabled={disabled||!identidad} onClick={()=>{void imprimir().then(lista=>{if(lista)alPrepararVista?.();});}} title={etiqueta}><svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v7H6zM18 12h1"/></svg><span>{etiqueta}</span></Boton>
 {error&&<p role="alert">{error}</p>}
 {identidad&&emitido&&<section ref={contenido} hidden className="semilla-reporte-impreso" style={{fontFamily:formato?.diseno?.fuente??"Arial",color:"#17251f",["--documento-acento" as string]:formato?.color??"#286b48"}}>
 {portada&&<PortadaInforme datos={portada} titulo={titulo} formato={formato} emision={emitido} version={version}/>}
 {portada?<div className="documento-continuacion"><strong>{identidad.institucion}</strong><span>{formato?.titulo||titulo}</span></div>:<><header>{formato?.mostrarLogo!==false&&identidad.logo&&<img src={identidad.logo} alt="Logo institucional"/>}<div><h1>{identidad.institucion}</h1>{formato?.mostrarLema!==false&&identidad.lema&&<small>{identidad.lema}</small>}<h2>{formato?.titulo??titulo}</h2></div></header><p className="documento-emision">Emitido por: {identidad.emisor} · {emitido}{version?' · Plantilla v'+version:''}</p></>}{children}{!!formato?.firmas.length&&<div className="documento-firmas">{formato.firmas.map((firma,i)=><span key={i}>{firma}</span>)}</div>}<footer>{formato?.pie&&<p>{formato.pie}</p>}SEMILLA · Documento generado desde el sistema.</footer></section>}</>;
}
