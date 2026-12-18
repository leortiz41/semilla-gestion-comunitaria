import { useState } from 'react';
import { hojasReporte, type DatosExcel } from './libroReporte';

export default function BotonExcel({ datos, disabled }: { datos: DatosExcel; disabled?: boolean }) {
  const [generando, setGenerando] = useState(false);
  const [error, setError] = useState(false);

  async function descargar() {
    setGenerando(true);
    setError(false);
    try {
      const { default: escribir } = await import('write-excel-file/browser');
      const fecha = new Date();
      const dia = fecha.toLocaleDateString('sv-SE', { timeZone: 'America/Tegucigalpa' });
      const nombre = datos.titulo.toLowerCase().replaceAll(' ', '-');
      await escribir(hojasReporte(datos, fecha), { worker: false }).toFile(`semilla-${nombre}-${dia}.xlsx`);
    } catch {
      setError(true);
    } finally {
      setGenerando(false);
    }
  }

  return <>
    <button type="button" className="secondary-button" disabled={disabled || generando || !datos.filas.length} onClick={descargar}>
      {generando ? 'Generando Excel…' : datos.fotos ? 'Exportar consolidado Excel' : 'Exportar Excel'}
    </button>
    {error && <span role="alert">No se pudo generar el Excel. Intentá de nuevo.</span>}
  </>;
}
