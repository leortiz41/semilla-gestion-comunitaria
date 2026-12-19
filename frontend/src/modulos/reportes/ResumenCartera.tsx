import type {resumirCartera} from './cartera';

export default function ResumenCartera({ resumen, moneda }: { resumen: ReturnType<typeof resumirCartera>; moneda: string }) {
  const { grupos, monto, comunidades, cantidad:total } = resumen;
  return <div className="portada-cartera">
    <div className="portada-cifras">
      <div><small>Proyectos</small><strong>{total}</strong></div>
      <div><small>Comunidades</small><strong>{comunidades}</strong></div>
      <div><small>Presupuesto total · {moneda}</small><strong>{monto}</strong></div>
    </div>
    <h3>Proyectos por estado</h3>
    {grupos.map(([estado, cantidad]) => <div className="portada-estado" key={estado}>
      <span>{estado}</span><div><div style={{width: cantidad * 100 / total + '%'}}/></div>
      <b>{cantidad}</b>
    </div>)}
  </div>;
}
