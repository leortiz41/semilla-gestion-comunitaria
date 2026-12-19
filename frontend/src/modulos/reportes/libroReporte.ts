import type { CellObject, FileContent, Row, Sheet } from 'write-excel-file/browser';

import { resumenFinanciero, sumarImportes } from './resumenFinanciero.ts';

export type DatosExcel = {
  institucion: string;
  titulo: string;
  filtros: string;
  indicadores: { etiqueta: string; valor: number }[];
  columnas: string[];
  filas: string[][];
  fotos?: string[][];
};

const azul = '#163450';
const verde = '#096858';
const numero = '#,##0';
const importe = '#,##0.00';

function encabezado(value: string): CellObject {
  return { value, type: String, backgroundColor: verde, textColor: '#FFFFFF',
    fontWeight: 'bold', alignVertical: 'center', height: 28, indent: 1 };
}

const esImporte = (columna: string) => /^(Presupuesto|Comprometido|Registrado|Confirmado|Pendiente de confirmar|Pendiente de registrar|Saldo presupuestario|Saldo por comprometer) \([^)]+\)$/.test(columna);
const esPorcentaje = (columna: string) => columna === 'Ejecución (%)';

function celda(valor: string, columna: string): CellObject {
  if (['Inicio', 'Fin', 'Fecha'].includes(columna) && /^\d{4}-\d{2}-\d{2}(T|$)/.test(valor)) {
    const fecha = new Date(valor.slice(0, 10) + 'T00:00:00Z');
    if (Number.isFinite(fecha.getTime())) return { value: fecha, type: Date, format: 'dd/mm/yyyy' };
  }
  const presupuesto = esImporte(columna);
  if (esPorcentaje(columna) && valor.trim() && Number.isFinite(Number(valor))) return { value: Number(valor) / 100, type: Number, format: '0.00%' };
  if ((presupuesto || ['Orden', 'Evidencias', 'Fotos registradas'].includes(columna))
      && valor.trim() && Number.isFinite(Number(valor))) {
    return { value: Number(valor), type: Number, format: presupuesto ? importe : numero };
  }
  return { value: valor, type: String, wrap: true };
}

function tabla(sheet: string, columnas: string[], filas: string[][]): Sheet<FileContent> {
  const anchos = columnas.map((nombre, j) => Math.min(55,
    filas.reduce((max, fila) => Math.max(max, fila[j].length + 3), Math.max(16, nombre.length + 6))));
  const data: Row[] = [columnas.map(encabezado)];
  filas.forEach((fila, i) => {
    const lineas = Math.max(...fila.map((v, j) => v.split('\n').reduce(
      (n, linea) => n + Math.max(1, Math.ceil(linea.length / (anchos[j] * 0.85))), 0)));
    data.push(fila.map((v, j) => ({
      ...celda(v, columnas[j]), backgroundColor: i % 2 ? '#EDF5F5' : '#FFFFFF',
      alignVertical: 'center', height: Math.min(400, 10 + 16 * lineas)
    })));
  });
  const financiero = columnas.includes('Ejecución (%)') && columnas.some(c => c.startsWith('Saldo por comprometer ('));
  if (financiero && filas.length) {
    const letra = (j: number) => String.fromCharCode(65 + j);
    const subtotal = (j: number) => `SUBTOTAL(109,${letra(j)}2:${letra(j)}${filas.length + 1})`;
    const p = columnas.findIndex(c => c.startsWith('Presupuesto ('));
    const d = columnas.findIndex(c => c.startsWith('Confirmado ('));
    data.push(columnas.map((c,j): CellObject => j === 0 ? encabezado('Total visible') :
      esImporte(c) ? {...encabezado(''), type:'Formula', value:subtotal(j), format:importe} :
      esPorcentaje(c) ? {...encabezado(''), type:'Formula', value:`IF(${subtotal(p)}>0,${subtotal(d)}/${subtotal(p)},"")`, format:'0.00%'} : encabezado('')));
  }
  const ultima = columnas[columnas.length - 1];
  if (ultima.startsWith('Presupuesto (') || ['Evidencias', 'Fotos registradas'].includes(ultima)) {
    const letra = String.fromCharCode(64 + columnas.length);
    data.push([{ ...encabezado('Total visible'), columnSpan: columnas.length - 1 },
      ...Array(columnas.length - 2).fill(null),
      { ...encabezado(''), type: 'Formula', value: `SUBTOTAL(109,${letra}2:${letra}${filas.length + 1})`,
        format: ultima.startsWith('Presupuesto (') ? importe : numero, align: 'right' }]);
  }
  return { sheet, data, columns: anchos.map(width => ({ width })), stickyRowsCount: 1,
    showGridLines: false, orientation: 'landscape',
    autoFilter: { from: { row: 1, column: 1 }, to: { row: filas.length + 1, column: columnas.length } } };
}

export function hojasReporte(datos: DatosExcel, fecha: Date): Sheet<FileContent>[] {
  const { institucion, titulo, filtros, indicadores, columnas, filas, fotos } = datos;
  const resumen: Row[] = [
    [{ ...encabezado(institucion || 'SEMILLA'), backgroundColor: azul, columnSpan: 2, height: 34 }, null],
    [{ ...encabezado(titulo), fontSize: 15, columnSpan: 2, height: 38 }, null],
    ['Generado en Honduras', fecha.toLocaleString('es-HN', { timeZone: 'America/Tegucigalpa' })],
    ['Filtros aplicados', { value: filtros, type: String, wrap: true, height: Math.min(400, 32 + 18 * Math.ceil(filtros.length / 48)) }],
    [encabezado('Indicador'), encabezado('Resultado al exportar')],
    ...indicadores.map(({ etiqueta, valor }): Row => [
      { value: etiqueta, backgroundColor: '#EDF5F5', height: 25, alignVertical: 'center' },
      { value: valor, format: numero, fontWeight: 'bold', textColor: verde, alignVertical: 'center' }
    ])
  ];
  const presupuesto = columnas.findIndex(c => c.startsWith('Presupuesto ('));
  const financiero = columnas.includes('Ejecución (%)') && columnas.some(c => c.startsWith('Saldo por comprometer ('));
  if (financiero) {
    const r = resumenFinanciero(filas);
    for (const j of [2,3,4,5,6,7,8,9]) resumen.push([columnas[j], {
      value: Number(sumarImportes(filas,j))/100, type:Number, format:importe, fontWeight:'bold', textColor:verde, height:26
    }]);
    resumen.push(['Ejecución financiera', r.presupuesto > 0n ? {value:Number(r.confirmado)/Number(r.presupuesto),type:Number,format:'0.00%'} : 'Sin presupuesto']);
  } else if (presupuesto >= 0) resumen.push([columnas[presupuesto], {
    value: filas.reduce((total, f) => total + (Number(f[presupuesto]) || 0), 0),
    format: importe, fontWeight: 'bold', textColor: verde, height: 26
  }]);
  const hojas: Sheet<FileContent>[] = [
    { sheet: 'Resumen', data: resumen, showGridLines: false, columns: [{ width: 34 }, { width: 58 }] },
    tabla('Detalle', columnas, filas)
  ];
  if (fotos?.length) hojas.push(tabla('Fotografías', ['Orden', 'Actividad', 'Fecha', 'Título', 'Descripción'], fotos));
  return hojas;
}
