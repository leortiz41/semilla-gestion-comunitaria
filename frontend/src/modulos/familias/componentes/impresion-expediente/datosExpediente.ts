import type {Perfil} from '../../EvaluacionFamilia';
import type {Integrante} from '../../IntegrantesFamilia';
import type {Categoria,Documento} from '../../DocumentosFamilia';
import {esFotoExpediente} from '../../archivosExpediente.ts';
type Brigada={id:string;donante:string;lider:string;asignada:boolean};
type Pedir=<T>(ruta:string)=>Promise<T>;
export async function cargarDatosExpediente(familiaId:string,pedir:Pedir){
 const base='/'+familiaId;
 const [{integrantes},{perfiles},{documentos},{categorias}]=await Promise.all([
  pedir<{integrantes:Integrante[]}>(base+'/integrantes'),
  pedir<{perfiles:Perfil[]}>(base+'/perfiles'),
  pedir<{documentos:Documento[]}>(base+'/documentos'),
  pedir<{categorias:Categoria[]}>('/documentos/categorias'),
 ]);
 const evaluaciones=await Promise.all(perfiles.map(async perfil=>({perfil,brigadas:(await pedir<{brigadas:Brigada[]}>(base+'/perfiles/'+perfil.id+'/brigadas')).brigadas.filter(b=>b.asignada)})));
 const fotos=await Promise.all(documentos.filter(d=>esFotoExpediente(d.tipoDocumento)).map(async documento=>{
  const {url}=await pedir<{url:string}>(base+'/documentos/'+documento.id+'/descarga');
  if(new URL(url).protocol!=='https:')throw Error('Acceso fotográfico no seguro');
  return {documento,url};
 }));
 return {integrantes,evaluaciones,documentos,categorias,fotos};
}
export type DatosExpediente=Awaited<ReturnType<typeof cargarDatosExpediente>>;
