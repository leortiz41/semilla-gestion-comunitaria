import { fetchConSesion } from '../../../../infraestructura/autenticacion/clienteSesion';
import {useState,Fragment} from 'react';
import {flushSync} from 'react-dom';
import BotonDocumento from '../../../../componentes/documentos/BotonDocumento';
import type {DatosGenerales,Perfil} from '../../EvaluacionFamilia';
import {tiposReferente} from '../referente-hogar/ReferenteHogar';
import {cargarDatosExpediente,type DatosExpediente} from './datosExpediente';

const API=import.meta.env.VITE_API_URL||'http://localhost:3000/api';
const siNo=(v:boolean|null)=>v===null?'Sin determinar':v?'Sí':'No';
const estados:Record<Perfil['estado'],string>={PENDIENTE:'Pendiente de evaluación',EVALUADO:'Evaluado',SELECCIONADO:'Seleccionado para apoyo',DESCARTADO:'No seleccionado',FINALIZADO:'Vivienda entregada / expediente finalizado'};
const mostrar=(v:string|number|null|undefined)=>v===null||v===undefined||v===''?'Sin registrar':String(v);
function Ficha({filas}:{filas:[string,string|number|null|undefined][]}){
 return <dl className="documento-datos">{filas.map(([etiqueta,valor])=><Fragment key={etiqueta}><dt>{etiqueta}</dt><dd>{mostrar(valor)}</dd></Fragment>)}</dl>;
}
export default function ImprimirExpedienteFamilia({token,familiaId,nombreFamilia,datosGenerales:g,alPrepararVista}:{token:string;familiaId:string;nombreFamilia:string;datosGenerales:DatosGenerales;alPrepararVista?:()=>void}){
 const [datos,setDatos]=useState<DatosExpediente|null>(null);
 async function preparar(){
  const pedido=await cargarDatosExpediente(familiaId,async <T,>(ruta:string)=>{
   const r=await fetchConSesion(API+'/familias'+ruta,{headers:{Authorization:'Bearer '+token},cache:'no-store'});
   if(!r.ok)throw Error('No fue posible consultar el expediente');
   return r.json() as Promise<T>;
  });
  flushSync(()=>setDatos(pedido));
 }
 const categoria=(codigo:string)=>datos?.categorias.find(c=>c.codigo===codigo)?.nombre||codigo;
 const referente=datos?.integrantes.find(i=>i.referenteTipo&&!i.fechaSalida);
 const nombreReferente=referente?[referente.primerNombre,referente.segundoNombre,referente.primerApellido,referente.segundoApellido].filter(Boolean).join(' '):nombreFamilia;
 return <BotonDocumento titulo="Expediente familiar" etiqueta="Expediente completo" alPrepararVista={alPrepararVista} preparar={preparar}>
  {datos&&<>
   <p className="documento-contexto"><strong>Confidencial · Uso interno autorizado</strong></p>
   <h3>{nombreReferente} · {g.codigo}</h3>
   <Ficha filas={[[ 'Comunidad',g.comunidad],['Número de casa',g.numeroCasa],['Dirección de referencia',g.direccionReferencia],['Estado del hogar',g.activo?'Activo':'Inactivo'],['Nombre histórico',g.nombreHistorico],['Referente del hogar',referente?.referenteTipo?tiposReferente[referente.referenteTipo]:'Sin definir'],['Teléfono',referente?.telefono],['Estado civil',referente?.estadoCivil],['Ocupación',referente?.ocupacion],['Integrantes activos',datos.integrantes.filter(i=>!i.fechaSalida).length]]}/>
   <h3>Integrantes del hogar</h3>
   {!datos.integrantes.length?<p>Sin integrantes registrados.</p>:<table><thead><tr><th>Nombre completo / parentesco</th><th>Datos personales</th><th>Escolaridad</th><th>Estado en hogar</th></tr></thead><tbody>{datos.integrantes.map(i=><tr key={i.id}>
    <td><strong>{[i.primerNombre,i.segundoNombre,i.primerApellido,i.segundoApellido].filter(Boolean).join(' ')}</strong><br/>{mostrar(i.parentesco)}{i.esJefeHogar&&<><br/>Responsable del hogar</>}{i.referenteTipo&&<><br/>{tiposReferente[i.referenteTipo]}</>}</td>
    <td>Nacimiento: {mostrar(i.fechaNacimiento)}<br/>Ocupación: {mostrar(i.ocupacion)}<br/>Teléfono: {mostrar(i.telefono)}<br/>Estado civil: {mostrar(i.estadoCivil)}</td>
    <td>{siNo(i.asisteEscuela)}{i.asisteEscuela&&<><br/>{mostrar(i.nivelEstudio)} · {mostrar(i.gradoEstudio)}</>}</td>
    <td>Ingreso: {mostrar(i.fechaIngreso)}<br/>{i.fechaSalida?'Salida: '+i.fechaSalida:'Activo'}</td></tr>)}</tbody></table>}
   <h3>Evaluaciones socioeconómicas, vivienda e historial de apoyos</h3>
   {!datos.evaluaciones.length&&<p>Sin evaluaciones ni apoyos registrados.</p>}
   {datos.evaluaciones.map(({perfil:p,brigadas})=><Fragment key={p.id}>
    <h3>{p.proyecto}</h3>
    <Ficha filas={[[ 'Fecha de evaluación',p.fechaPerfil],['Estado',estados[p.estado]],['Nivel de riesgo',p.nivelRiesgo],['Integrantes declarados',p.numeroIntegrantes],['Habitaciones',p.numeroHabitaciones],['Área útil (m²)',p.areaUtilConstruccion],['Tipo de vivienda',p.tipoVivienda],['Condición del terreno',p.condicionTerreno],['Ingreso mensual (L)',p.ingresoMensual],['Fuente de ingresos',p.fuenteIngresos],['Electricidad',siNo(p.tieneElectricidad)],['Agua',siNo(p.tieneAgua)],['Pila',siNo(p.tienePila)],['Fosa',siNo(p.tieneFosa)],['Teléfono registrado',p.telefonoContacto],['Estado civil registrado',p.estadoCivil],['Observaciones',p.observaciones],['Motivo de revisión',p.motivoRevision],['Brigada patrocinadora',brigadas.map(b=>b.donante+' · '+b.lider).join('; ')||'Sin asignar']]}/>
   </Fragment>)}
   <h3>Documentos y evidencias adjuntas</h3>
   {!datos.documentos.length?<p>Sin archivos adjuntos.</p>:<table><thead><tr><th>Categoría</th><th>Archivo</th><th>Fecha de carga</th><th>Observación</th></tr></thead><tbody>{datos.documentos.map(d=><tr key={d.id}><td>{categoria(d.tipoDocumento)}</td><td>{d.nombreArchivo}<br/>{(d.tamanoBytes/1048576).toFixed(2)} MB</td><td>{new Date(d.creadoEn).toLocaleDateString('es-HN')}</td><td>{mostrar(d.observaciones)}</td></tr>)}</tbody></table>}
   <p className="documento-contexto">Los archivos PDF se consultan por separado en el expediente digital. La carga de un respaldo no certifica su validez jurídica ni aprueba el apoyo.</p>
   <h3>Fotografías del hogar</h3>
   {!datos.fotos.length?<p>Sin fotografías registradas.</p>:<div className="documento-galeria">{datos.fotos.map(({documento:d,url})=><figure key={d.id}><img src={url} referrerPolicy="no-referrer" alt={categoria(d.tipoDocumento)}/><figcaption>{categoria(d.tipoDocumento)} · {new Date(d.creadoEn).toLocaleDateString('es-HN')}</figcaption></figure>)}</div>}
  </>}
 </BotonDocumento>;
}
