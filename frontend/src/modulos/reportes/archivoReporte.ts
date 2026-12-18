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
export function exportar(informe:Informe,filas:Fila[]){
 const csv='\uFEFF'+[informe.columnas,...filas].map(f=>f.map(celdaCsv).join(',')).join('\r\n');
 const archivo=new Blob([csv],{type:'text/csv;charset=utf-8'});
 const nombre='semilla-'+informe.titulo.toLowerCase().replaceAll(' ','-')+'.csv';
 descargarArchivo(archivo,nombre);
 return {archivo,nombre};

}
