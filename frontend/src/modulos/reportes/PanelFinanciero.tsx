import TarjetaIndicador,{type TonoIndicador} from '../../shared/componentes/tarjeta-indicador/TarjetaIndicador';
import {Wallet,ClipboardCheck,Banknote,Landmark,Clock,ChartNoAxesCombined} from 'lucide-react';
import {formatoFinanciero,resumenFinanciero} from './resumenFinanciero';
export default function PanelFinanciero({filas,moneda,indicadores}:{filas:string[][];moneda:string;indicadores:{etiqueta:string;valor:number}[]}){
 const r=resumenFinanciero(filas);
 const tarjetas=[
 ['Presupuesto asignado',r.presupuesto,Wallet,'Inversión planificada','azul'],
 ['Comprometido',r.comprometido,ClipboardCheck,'Solicitudes aprobadas','naranja'],
 ['Desembolsos confirmados',r.confirmado,Banknote,'Pagos efectivamente confirmados','verde'],
 ['Disponible para comprometer',r.disponible,Landmark,'Presupuesto aún no comprometido','azul'],
 ['Pendiente de confirmar',r.pendiente,Clock,'Desembolsos registrados por confirmar','marron']
 ] satisfies readonly (readonly [string,bigint,typeof Wallet,string,TonoIndicador])[];
 return <section className="finanzas-resumen" aria-label="Resumen financiero ejecutivo">
 <div className="finanzas-tarjetas">{tarjetas.map(([titulo,valor,Icono,detalle,tono])=><TarjetaIndicador key={titulo} etiqueta={titulo} valor={formatoFinanciero(valor,moneda)} detalle={detalle} tono={tono} negativo={valor<0n} icono={<Icono size={19} strokeWidth={1.7}/>}/>)}
 <TarjetaIndicador etiqueta="Ejecución financiera" valor={r.ejecucion===null?'—':r.ejecucion.toFixed(2)+'%'} tono="verde" icono={<ChartNoAxesCombined size={19} strokeWidth={1.7}/>} detalle="Confirmado respecto al presupuesto">{r.ejecucion!==null&&<progress aria-label="Ejecución financiera" max={100} value={Math.max(0,Math.min(100,r.ejecucion))}/>}</TarjetaIndicador></div>
 <div className="finanzas-alertas">{indicadores.map(i=><span key={i.etiqueta}><strong>{i.valor}</strong> {i.etiqueta}</span>)}</div>
 <p>Corte acumulado · El saldo presupuestario descuenta únicamente desembolsos confirmados.</p>
 </section>;
}
