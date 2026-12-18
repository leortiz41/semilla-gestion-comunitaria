import { useEffect, useRef, useState } from 'react';
import { reabrirVista } from '../../componentes/documentos/vistaImpresion';
import { descargarArchivo } from './archivoReporte';
import { useHistorial, type Entrada } from './SesionReportes';

export default function HistorialReportes() {
  const historial = useHistorial();
  const [error, setError] = useState('');
  const ventana = useRef<Window | null>(null);
  useEffect(() => () => ventana.current?.close(), []);
  if (!historial) return null;
  function recuperar(v: Entrada) {
    setError('');
    try {
      if (v.tipo === 'Vista PDF') {
        ventana.current?.close();
        ventana.current = reabrirVista(v.captura);
      } else descargarArchivo(v.archivo, v.nombre);
    } catch {
      setError('No se pudo recuperar el informe. Verificá los permisos de ventanas emergentes.');
    }
  }
  return <details className="panel-card reportes-historial">
    <summary>Historial de informes ({historial.entradas.length})</summary>
    <p>Hasta 10 exportaciones y vistas de impresión de esta sesión, según el tamaño de los archivos. Se eliminan al recargar o cerrar sesión.</p>
    {error && <p role="alert">{error}</p>}
    {historial.entradas.map((v, i) => <div key={i}>
      <div><strong>{v.titulo} · {v.tipo}</strong><p>{v.filtros}</p>
        <small>{v.fecha.toLocaleString('es-HN')}</small></div>
      <button type="button" className="secondary-button" onClick={() => recuperar(v)}>
        {v.tipo === 'Vista PDF' ? 'Volver a abrir' : 'Descargar de nuevo'}
      </button>
    </div>)}
    {!!historial.entradas.length && <button className="secondary-button" type="button" onClick={() => {
      ventana.current?.close(); historial.limpiar(); setError('');
    }}>Vaciar historial</button>}
  </details>;
}
