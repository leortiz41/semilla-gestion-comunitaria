import { prepararDocumentoFinanciero } from './documentoFinanciero';
type Props={filas:string[][];moneda:string;columnas:string[];filtros:string};
export function CifrasFinancierasPDF({filas,moneda}:Pick<Props,'filas'|'moneda'>){
 const {cifras}=prepararDocumentoFinanciero(filas,moneda);
 return <div className="documento-finanzas-cifras">{cifras.map(([etiqueta,valor])=><div key={etiqueta}><span>{etiqueta}</span><strong>{valor}</strong></div>)}</div>;
}
export default function InformeFinancieroPDF({filas,moneda,columnas,filtros}:Props){
 const {grupos}=prepararDocumentoFinanciero(filas,moneda);
 return <section className="documento-finanzas"><h3>Resumen ejecutivo financiero</h3><p>Filtros: {filtros} · {filas.length} proyectos · Moneda: {moneda||'No indicada'}</p>
 <CifrasFinancierasPDF filas={filas} moneda={moneda}/>
 <p>El saldo presupuestario descuenta únicamente desembolsos confirmados. El saldo por comprometer descuenta solicitudes aprobadas o pagadas. Corte acumulado.</p>
 {grupos.map(g=><section key={g.titulo}><h3>{g.titulo}</h3><table><thead><tr>{g.indices.map(j=><th key={j} scope="col">{columnas[j].replace(/ \([^)]+\)$/,'')}</th>)}</tr></thead><tbody>{g.filas.map((f,i)=><tr key={i}>{f.map((v,k)=><td key={k} className={g.indices[k]>=2&&g.indices[k]<=10?'documento-finanzas-numero':undefined}>{v}</td>)}</tr>)}</tbody></table></section>)}
 </section>;
}
