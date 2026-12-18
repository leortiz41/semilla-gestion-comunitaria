import type {Informe,Fila} from './consultarReporte';
export function descargarArchivo(archivo: Blob, nombre: string) {
  const url = URL.createObjectURL(archivo);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function celdaCsv(v:string){const seguro=/^[\s]*[=+@-]|^[\t\r\n]/.test(v)?"'"+v:v;return '"'+seguro.replaceAll('"','""')+'"';}
export function construirCsv(columnas:string[],filas:string[][]){
 const financiero=columnas.includes('Ejecución (%)')&&columnas.some(c=>c.startsWith('Saldo por comprometer ('));
 const numerica=(j:number)=>financiero&&(/^(Presupuesto|Comprometido|Registrado|Confirmado|Pendiente de confirmar|Pendiente de registrar|Saldo presupuestario|Saldo por comprometer) \([^)]+\)$/.test(columnas[j])||columnas[j]==='Ejecución (%)');
 return '\uFEFF'+[columnas.map(celdaCsv).join(','),...filas.map(f=>f.map((v,j)=>numerica(j)&&/^-?\d+(\.\d{1,2})?$/.test(v)?v:celdaCsv(v)).join(','))].join('\r\n');
}
export function exportar(informe:Informe,filas:Fila[]){
 const csv=construirCsv(informe.columnas,filas);
 const archivo=new Blob([csv],{type:'text/csv;charset=utf-8'});
 const nombre='semilla-'+informe.titulo.toLowerCase().replaceAll(' ','-')+'.csv';
 descargarArchivo(archivo,nombre);
 return {archivo,nombre};

}
