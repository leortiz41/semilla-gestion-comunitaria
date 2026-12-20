import { fetchConSesion } from '../../../../infraestructura/autenticacion/clienteSesion';
import {useState} from 'react';
import {flushSync} from 'react-dom';
import BotonDocumento from '../../../../componentes/documentos/BotonDocumento';
import Boton from '../../../../shared/componentes/boton/Boton';
import {useIdentidadDocumental} from '../../../../contextos/IdentidadDocumental';
import {usePlantillaPublicada} from '../../../../componentes/documentos/usePlantillaPublicada';
import {camposFotoFamilia,etiquetasFichaFamilia,fichaFamiliaPredeterminada,normalizarFichaFamilia} from '../../../../componentes/documentos/fichaFamiliaFormato';
import type {Bloque} from '../../../../componentes/documentos/tiposPlantilla';
import type {DatosGenerales} from '../../EvaluacionFamilia';
import {cargarFichaFamilia,valoresFichaFamilia} from './datosFichaFamilia';

const API=import.meta.env.VITE_API_URL||'http://localhost:3000/api';
export default function ImprimirFichaFamilia({token,familiaId,nombreFamilia,datosGenerales:g,alPrepararVista}:{token:string;familiaId:string;nombreFamilia:string;datosGenerales:DatosGenerales;alPrepararVista?:()=>void}){
 const {plantilla,listo,error,recargar}=usePlantillaPublicada(token,true,'expediente_familia');
 const identidad=useIdentidadDocumental();
 const formato=plantilla?normalizarFichaFamilia(plantilla.configuracion):fichaFamiliaPredeterminada(identidad?.color,Boolean(identidad?.logo),Boolean(identidad?.lema));
 const [datos,setDatos]=useState<Awaited<ReturnType<typeof cargarFichaFamilia>>|null>(null);
 async function preparar(){
  const pedido=await cargarFichaFamilia(familiaId,formato.campos,async <T,>(ruta:string)=>{
   const r=await fetchConSesion(API+'/familias'+ruta,{headers:{Authorization:'Bearer '+token},cache:'no-store'});
   if(!r.ok)throw Error('No fue posible consultar la ficha');
   return r.json() as Promise<T>;
  });
  flushSync(()=>setDatos(pedido));
 }
 const bloques:Bloque[]=formato.diseno?.bloques??formato.campos.map(valor=>({tipo:'campo',valor,ancho:2,alineacion:'left',tamano:10,negrita:false}));
 const valores=datos?valoresFichaFamilia(g,nombreFamilia,datos.integrantes,datos.perfiles):{};
 return <><BotonDocumento titulo="Ficha de presentación familiar" etiqueta="Ficha resumida" alPrepararVista={alPrepararVista} disabled={!listo} formato={formato} version={plantilla?.version} preparar={preparar}>
  {datos&&<><p className="documento-contexto">Datos personales · Compartir únicamente con autorización de la familia.</p>
   <div className="documento-bloques documento-ficha-familia">{bloques.map((b,i)=><div key={i} className="documento-bloque" style={{gridColumn:'span '+b.ancho,textAlign:b.alineacion,fontSize:b.tamano+'pt',fontWeight:b.negrita?'bold':'normal'}}>
    {b.tipo==='campo'?<><strong>{etiquetasFichaFamilia[b.valor]}</strong>{camposFotoFamilia.includes(b.valor)?datos.fotos[b.valor]?<figure className="documento-ficha-foto"><img src={datos.fotos[b.valor]} alt={etiquetasFichaFamilia[b.valor]} referrerPolicy="no-referrer"/></figure>:<p>Sin fotografía registrada</p>:<p>{valores[b.valor]??'Sin registrar'}</p>}</>:b.tipo==='texto'?<p>{b.valor}</p>:b.tipo==='separador'?<hr/>:null}
   </div>)}</div>
  </>}
 </BotonDocumento>{error&&<><span role="alert">No se pudo consultar la plantilla de ficha.</span><Boton onClick={recargar}>Reintentar</Boton></>}</>;
}
