export function estadoCartera(valor: string) {
  const texto = valor.replaceAll('_', ' ').toLocaleLowerCase('es').replace('ejecucion','ejecución').replace('planificacion','planificación') || 'sin estado';
  return texto[0].toLocaleUpperCase('es') + texto.slice(1);
}

export function formatoMonto(valor: number) {
  return valor.toLocaleString('es-HN', {minimumFractionDigits:2, maximumFractionDigits:2});
}

export default function ResumenCartera({ filas, moneda }: { filas: string[][]; moneda: string }) {
  const estados = new Map<string, number>();
  let centavos = 0;
  let completos = true;
  for (const fila of filas) {
    const estado = estadoCartera(fila[3]);
    estados.set(estado, (estados.get(estado) ?? 0) + 1);
    if (fila[6].trim() && Number.isFinite(Number(fila[6]))) centavos += Math.round(Number(fila[6]) * 100);
    else completos = false;
  }
  const monto = formatoMonto(centavos / 100);
  const grupos = [...estados].sort((a,b) => b[1] - a[1]);
  if (grupos.length > 4) grupos.push(['otros estados', grupos.splice(3).reduce((n, [,v]) => n+v, 0)]);
  return <div className="portada-cartera">
    <div className="portada-cifras">
      <div><small>Proyectos</small><strong>{filas.length}</strong></div>
      <div><small>Comunidades</small><strong>{new Set(filas.map(f=>f[1]).filter(Boolean)).size}</strong></div>
      <div><small>Presupuesto total · {moneda}</small><strong>{completos ? monto : 'Sin datos completos'}</strong></div>
    </div>
    <h3>Proyectos por estado</h3>
    {grupos.map(([estado, cantidad]) => <div className="portada-estado" key={estado}>
      <span>{estado}</span><div><div style={{width: cantidad * 100 / filas.length + '%'}}/></div>
      <b>{cantidad}</b>
    </div>)}
  </div>;
}
