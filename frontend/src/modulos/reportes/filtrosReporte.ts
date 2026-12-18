import type { Informe } from './consultarReporte';

export function indicesFiltrados(informe: Informe | null, busqueda: string, filtros: Record<string,string>, desde: string, hasta: string): number[] {
  if (!informe || (desde && hasta && desde > hasta)) return [];
  const fecha = informe.columnas.indexOf('Fecha');
  const texto = busqueda.trim().toLocaleLowerCase('es-HN');
  return informe.filas.flatMap((fila, i) => {
    const coincideTexto = fila.some(c => c.toLocaleLowerCase('es-HN').includes(texto));
    const coincideFiltros = Object.entries(filtros).every(([k,v]) => !v || fila[informe.columnas.indexOf(k)] === v);
    const dia = fecha >= 0 ? fila[fecha].slice(0,10) : '';
    return coincideTexto && coincideFiltros && (fecha < 0 || ((!desde || dia >= desde) && (!hasta || dia <= hasta))) ? [i] : [];
  });
}
