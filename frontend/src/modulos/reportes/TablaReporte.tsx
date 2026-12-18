import {estadoCartera,formatoMonto} from './cartera';
import type {Fila,Id} from './consultarReporte';
export default function TablaReporte({registros,columnas,id,impresion=false}:{registros:Fila[];columnas:string[];id:Id|null;impresion?:boolean}){
  const cartera=impresion&&id==='proyectos';
  function mostrar(valor:string,columna:number){
   if(!cartera)return valor;
   if(!valor.trim())return '—';
   const nombre=columnas[columna];
   if(nombre==='Estado')return estadoCartera(valor);
   if(nombre==='Inicio'||nombre==='Fin')return valor.slice(0,10).split('-').reverse().join('/');
   if(nombre?.startsWith('Presupuesto (')&&Number.isFinite(Number(valor)))return formatoMonto(Number(valor));
   return valor;
  }
  return <table className={cartera?'documento-cartera':undefined}><thead><tr>{columnas.map(c=><th key={c} scope="col">{c}</th>)}</tr></thead><tbody>{registros.map((f,i)=><tr key={i}>{f.map((c,j)=><td key={j}>{mostrar(c,j)}</td>)}</tr>)}</tbody></table>;}
