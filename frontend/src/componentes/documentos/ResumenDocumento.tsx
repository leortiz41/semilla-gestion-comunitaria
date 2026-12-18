export default function ResumenDocumento({indicadores,contexto}:{indicadores:{etiqueta:string;valor:string|number}[];contexto?:string}){
 return <section className="documento-resumen"><h3>Resumen ejecutivo</h3>{contexto&&<p className="documento-contexto">{contexto}</p>}<div className="documento-indicadores">{indicadores.map(i=><div key={i.etiqueta}><strong>{i.valor}</strong><span>{i.etiqueta}</span></div>)}</div></section>;
}
