import Boton from '../../shared/componentes/boton/Boton';
import { descargarArchivo } from './archivoReporte';
import {useRegistrarInforme} from './SesionReportes';
import { useState } from 'react';
import { hojasReporte, type DatosExcel } from './libroReporte';

export default function BotonExcel({ datos, disabled }: { datos: DatosExcel; disabled?: boolean }) {
  const registrar = useRegistrarInforme();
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
      const archivo = await escribir(hojasReporte(datos, fecha), { worker: false }).toBlob();
      const fichero = (`semilla-${nombre}-${dia}.xlsx`);
      descargarArchivo(archivo, fichero);
      registrar?.({tipo:'Excel', titulo:datos.titulo, filtros:datos.filtros, archivo, nombre:fichero});
    } catch {
      setError(true);
    } finally {
      setGenerando(false);
    }
  }

  return <>
    <Boton variante="documental" ocupado={generando} type="button" className="secondary-button" disabled={disabled || generando || !datos.filas.length} onClick={descargar}>
      {generando ? 'Generando Excel…' : datos.fotos ? 'Exportar consolidado Excel' : 'Exportar Excel'}
    </Boton>
    {error && <span role="alert">No se pudo generar el Excel. Intentá de nuevo.</span>}
  </>;
}
