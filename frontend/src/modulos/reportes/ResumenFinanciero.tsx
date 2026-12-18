import {formatoFinanciero,resumenFinanciero} from './resumenFinanciero';
export default function ResumenFinanciero({filas,moneda,indicadores}:{filas:string[][];moneda:string;indicadores:{etiqueta:string;valor:number}[]}){
 const r=resumenFinanciero(filas);
 const tarjetas=[['Presupuesto asignado',r.presupuesto],['Comprometido',r.comprometido],['Desembolsos confirmados',r.confirmado],['Disponible para comprometer',r.disponible],['Pendiente de confirmar',r.pendiente]] as const;
 return <section className="finanzas-resumen" aria-label="Resumen financiero ejecutivo">
 <div className="finanzas-tarjetas">{tarjetas.map(([titulo,valor])=><div className="finanzas-tarjeta" key={titulo}><span>{titulo}</span><strong className={valor<0n?'finanzas-negativo':undefined}>{formatoFinanciero(valor,moneda)}</strong></div>)}
 <div className="finanzas-tarjeta"><span>Ejecución financiera</span><strong>{r.ejecucion===null?'—':r.ejecucion.toFixed(2)+'%'}</strong>{r.ejecucion!==null&&<progress aria-label="Ejecución financiera" max={100} value={Math.max(0,Math.min(100,r.ejecucion))}/>}</div></div>
 <div className="finanzas-alertas">{indicadores.map(i=><span key={i.etiqueta}><strong>{i.valor}</strong> {i.etiqueta}</span>)}</div>
 <p>Corte acumulado · El saldo presupuestario descuenta únicamente desembolsos confirmados.</p>
 </section>;
}
