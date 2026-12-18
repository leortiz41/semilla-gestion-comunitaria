import { formatoFinanciero, sumarImportes, resumenFinanciero } from './resumenFinanciero.ts';

export function prepararDocumentoFinanciero(filas:string[][],moneda:string){
 const r=resumenFinanciero(filas);
 const dinero=(v:bigint)=>formatoFinanciero(v,moneda);
 const cifras=[
 ['Presupuesto asignado',dinero(r.presupuesto)],
 ['Comprometido',dinero(r.comprometido)],
 ['Desembolsos confirmados',dinero(r.confirmado)],
 ['Pendiente de confirmar',dinero(r.pendiente)],
 ['Saldo por comprometer',dinero(r.disponible)],
 ['Ejecución financiera',r.ejecucion===null?'Sin presupuesto':r.ejecucion.toFixed(2)+'%']
 ];
 const grupos=[
 {titulo:'Presupuesto y ejecución',indices:[0,1,2,3,5,10]},
 {titulo:'Desembolsos y saldos',indices:[0,4,6,7,8,9]},
 {titulo:'Alertas financieras',indices:[0,1,11]}
 ];
 return {cifras,grupos:grupos.map(g=>({...g,filas:filas.map(f=>g.indices.map(j=>j>=2&&j<=9?dinero(sumarImportes([f],j)):j===10?(f[j]?f[j]+'%':'—'):f[j]))}))};
}
