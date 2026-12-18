import {Wallet,ClipboardCheck,Banknote,Landmark,Clock,ChartNoAxesCombined} from 'lucide-react';
import {formatoFinanciero,resumenFinanciero} from './resumenFinanciero';
export default function PanelFinanciero({filas,moneda,indicadores}:{filas:string[][];moneda:string;indicadores:{etiqueta:string;valor:number}[]}){
 const r=resumenFinanciero(filas);
 const tarjetas=[
 ['Presupuesto asignado',r.presupuesto,Wallet,'Inversión planificada','base'],
 ['Comprometido',r.comprometido,ClipboardCheck,'Solicitudes aprobadas','base'],
 ['Desembolsos confirmados',r.confirmado,Banknote,'Pagos efectivamente confirmados','positivo'],
 ['Disponible para comprometer',r.disponible,Landmark,'Presupuesto aún no comprometido','base'],
 ['Pendiente de confirmar',r.pendiente,Clock,'Desembolsos registrados por confirmar','pendiente']
 ] as const;
 return <section className="finanzas-resumen" aria-label="Resumen financiero ejecutivo">
 <div className="finanzas-tarjetas">{tarjetas.map(([titulo,valor,Icono,detalle,tono])=><article className={"finanzas-tarjeta finanzas-tarjeta--"+tono} key={titulo}><div className="finanzas-tarjeta__cabecera"><span>{titulo}</span><span className="finanzas-tarjeta__icono"><Icono size={19} strokeWidth={1.7} aria-hidden="true"/></span></div><strong className={valor<0n?'finanzas-negativo':undefined}>{formatoFinanciero(valor,moneda)}</strong><small>{detalle}</small></article>)}
 <article className="finanzas-tarjeta"><div className="finanzas-tarjeta__cabecera"><span>Ejecución financiera</span><span className="finanzas-tarjeta__icono"><ChartNoAxesCombined size={19} strokeWidth={1.7} aria-hidden="true"/></span></div><strong>{r.ejecucion===null?'—':r.ejecucion.toFixed(2)+'%'}</strong>{r.ejecucion!==null&&<progress aria-label="Ejecución financiera" max={100} value={Math.max(0,Math.min(100,r.ejecucion))}/>}<small>Confirmado respecto al presupuesto</small></article></div>
 <div className="finanzas-alertas">{indicadores.map(i=><span key={i.etiqueta}><strong>{i.valor}</strong> {i.etiqueta}</span>)}</div>
 <p>Corte acumulado · El saldo presupuestario descuenta únicamente desembolsos confirmados.</p>
 </section>;
}
