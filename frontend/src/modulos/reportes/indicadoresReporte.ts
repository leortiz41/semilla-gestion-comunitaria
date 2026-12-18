import type {Id,Informe,Fila} from './consultarReporte';
import type {resumirCartera} from './cartera';
export function calcularIndicadores(id:Id|null,informe:Informe|null,filas:Fila[],avances:NonNullable<Informe['avances']>,cartera:ReturnType<typeof resumirCartera>){
  if(!informe)return [];
  const distintos=(nombre:string)=>{const i=informe.columnas.indexOf(nombre);return new Set(filas.map(f=>f[i]).filter(Boolean)).size;};
  if((id==='evidencias'||id==='consolidado'))return [{etiqueta:'Avances',valor:avances.length},{etiqueta:'Proyectos',valor:new Set(avances.map(a=>a.proyectoId)).size},{etiqueta:'Avances validados',valor:avances.filter(a=>a.estadoRevision==='VALIDADO').length},{etiqueta:'Evidencias registradas',valor:avances.reduce((n,a)=>n+a.cantidadEvidencias,0)}];
  if(id==='financiero'){
    return [{etiqueta:'Proyectos',valor:filas.length},{etiqueta:'Proyectos con alertas',valor:filas.filter(f=>f[11]!=='Sin alertas').length},{etiqueta:'Sin presupuesto',valor:filas.filter(f=>f[11]?.includes('Sin presupuesto')).length},{etiqueta:'Sobreejecuciones',valor:filas.filter(f=>f[11]?.includes('Sobreejecución')).length}];
  }
  if(id==='comunidades')return [{etiqueta:'Comunidades',valor:filas.length},{etiqueta:'Activas',valor:filas.filter(f=>f[4]==='Activa').length},{etiqueta:'Municipios (nombres)',valor:distintos('Municipio')},{etiqueta:'Departamentos',valor:distintos('Departamento')}];
  return [{etiqueta:'Proyectos',valor:filas.length},{etiqueta:'Comunidades (nombres)',valor:cartera.comunidades},{etiqueta:'Tipos de proyecto',valor:cartera.tipos},{etiqueta:'Estados presentes',valor:cartera.estados}];
}
