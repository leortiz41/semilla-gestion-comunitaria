import type { ProyectoAdministrativo } from '../../lib/api';

export type ProyectoCartera = Pick<ProyectoAdministrativo, 'estado'|'comunidad'|'presupuesto'|'tipo'>;

export function estadoCartera(valor: string) {
  const texto = valor.replaceAll('_', ' ').toLocaleLowerCase('es').replace('ejecucion','ejecución').replace('planificacion','planificación') || 'sin estado';
  return texto[0].toLocaleUpperCase('es') + texto.slice(1);
}

export function formatoMonto(valor: number) {
  return valor.toLocaleString('es-HN', {minimumFractionDigits:2, maximumFractionDigits:2});
}

export function resumirCartera(proyectos: ProyectoCartera[]) {
  const estados = new Map<string, number>();
  let centavos = 0;
  let completos = true;
  for (const fila of proyectos) {
    const estado = estadoCartera(fila.estado);
    estados.set(estado, (estados.get(estado) ?? 0) + 1);
    if (String(fila.presupuesto).trim() && Number.isFinite(Number(String(fila.presupuesto)))) centavos += Math.round(Number(String(fila.presupuesto)) * 100);
    else completos = false;
  }
  const monto = formatoMonto(centavos / 100);
  const grupos = [...estados].sort((a,b) => b[1] - a[1]);
  if (grupos.length > 4) grupos.push(['otros estados', grupos.splice(3).reduce((n, [,v]) => n+v, 0)]);
  return {
    grupos,
    monto: completos ? monto : 'Sin datos completos',
    comunidades:new Set(proyectos.map(p=>p.comunidad).filter(Boolean)).size,
    tipos:new Set(proyectos.map(p=>p.tipo).filter(Boolean)).size,
    estados:new Set(proyectos.map(p=>p.estado).filter(Boolean)).size,
    cantidad:proyectos.length
  };
}
