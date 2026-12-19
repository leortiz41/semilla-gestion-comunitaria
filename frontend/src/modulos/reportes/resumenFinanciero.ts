export function sumarImportes(filas:string[][],columna:number):bigint {
 return filas.reduce((total,fila)=>{
  const valor=fila[columna]??'';
  if(!/^-?\d+(\.\d{1,2})?$/.test(valor))throw new Error('Importe financiero inválido');
  const [entero,decimal='']=valor.replace(/^-/,'').split('.');
  return total+(valor.startsWith('-')?-1n:1n)*(BigInt(entero)*100n+BigInt(decimal.padEnd(2,'0')));
 },0n);
}
export function formatoFinanciero(valor:bigint,moneda:string){
 const negativo=valor<0n, absoluto=negativo?-valor:valor;
 return (negativo?'-':'')+(moneda==='HNL'?'L ':moneda?moneda+' ':'')+new Intl.NumberFormat('en-US').format(absoluto/100n)+'.'+String(absoluto%100n).padStart(2,'0');
}
export function resumenFinanciero(filas:string[][]){
 const presupuesto=sumarImportes(filas,2),comprometido=sumarImportes(filas,3),confirmado=sumarImportes(filas,5);
 return {presupuesto,comprometido,confirmado,pendiente:sumarImportes(filas,6),disponible:sumarImportes(filas,9),ejecucion:presupuesto>0n?Number(confirmado*10000n/presupuesto)/100:null};
}
