import type {DatosGenerales,Perfil} from '../../EvaluacionFamilia';
import type {Integrante} from '../../IntegrantesFamilia';
import type {Documento} from '../../DocumentosFamilia';

type Pedir=<T>(ruta:string)=>Promise<T>;
const nombre=(i:Integrante)=>[i.primerNombre,i.segundoNombre,i.primerApellido,i.segundoApellido].filter(Boolean).join(' ');
const relaciones:Record<string,string>={MADRE:'Madre',PADRE:'Padre',ABUELA:'Abuela',ABUELO:'Abuelo',TUTOR:'Tutor/a',OTRO:'Referente'};
const relacion=(i:Integrante)=>i.referenteTipo?relaciones[i.referenteTipo]:i.parentesco||'Integrante';
const resumen=(i:Integrante)=>nombre(i)+' · '+relacion(i);
const masReciente=<T,>(lista:T[],fecha:(i:T)=>string)=>[...lista].sort((a,b)=>fecha(b).localeCompare(fecha(a)))[0];
export function valoresFichaFamilia(g:DatosGenerales,nombreFamilia:string,integrantes:Integrante[],perfiles:Perfil[]):Record<string,string>{
 const activos=integrantes.filter(i=>!i.fechaSalida);
 const referente=activos.find(i=>i.referenteTipo);
 // No inferir filiaciones ni tutorías: conservar solamente las relaciones registradas.
 const responsables=activos.filter(i=>i.referenteTipo||i.esJefeHogar||['Cónyuge','Padre/Madre','Tutor/a','Tutor','Tutora'].includes(i.parentesco??''));
 const perfil=masReciente(perfiles,p=>p.fechaPerfil);
 const monto=perfil?.ingresoMensual;
 const ingreso=monto!==null&&monto!==undefined?new Intl.NumberFormat('es-HN',{style:'currency',currency:'HNL'}).format(Number(monto))+' · Evaluación '+perfil.fechaPerfil.slice(0,10):'Sin registrar';
 return {referencia:g.codigo,familia:referente?nombre(referente):nombreFamilia,comunidad:g.comunidad,
  responsables:responsables.map(resumen).join('\n')||'Sin registrar',
  telefono:referente?.telefono||responsables.find(i=>i.telefono)?.telefono||perfil?.telefonoContacto||'Sin registrar',
  ingresoMensual:ingreso,cantidadIntegrantes:String(activos.length),integrantes:activos.map(resumen).join('\n')||'Sin integrantes registrados',
  escolaridad:activos.filter(i=>i.asisteEscuela).map(i=>nombre(i)+' · '+[i.nivelEstudio,i.gradoEstudio].filter(Boolean).join(' ')).join('\n')||'Sin escolaridad registrada',
 };
}
export async function cargarFichaFamilia(familiaId:string,campos:string[],pedir:Pedir){
 const base='/'+familiaId;
 const necesitaFoto=campos.includes('fotoFamilia')||campos.includes('fotoVivienda');
 const [{integrantes},{perfiles},{documentos}]=await Promise.all([
  pedir<{integrantes:Integrante[]}>(base+'/integrantes'),
  campos.some(c=>c==='ingresoMensual'||c==='telefono')?pedir<{perfiles:Perfil[]}>(base+'/perfiles'):Promise.resolve({perfiles:[]}),
  necesitaFoto?pedir<{documentos:Documento[]}>(base+'/documentos'):Promise.resolve({documentos:[]}),
 ]);
 const fotos:Record<string,string>={};
 await Promise.all((['fotoFamilia','fotoVivienda'] as const).filter(c=>campos.includes(c)).map(async campo=>{
  const tipo=campo==='fotoFamilia'?'FOTO_FAMILIA':'FOTO_VIVIENDA_ACTUAL';
  const documento=masReciente(documentos.filter(d=>d.tipoDocumento===tipo),d=>d.creadoEn);
  if(!documento)return;
  const {url}=await pedir<{url:string}>(base+'/documentos/'+documento.id+'/descarga');
  if(new URL(url).protocol!=='https:')throw Error('Acceso fotográfico no seguro');
  fotos[campo]=url;
 }));
 return {integrantes,perfiles,fotos};
}
