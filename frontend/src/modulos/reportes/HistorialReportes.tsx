import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { reabrirVista, type Captura } from '../../componentes/documentos/vistaImpresion';

type Informe = { titulo: string; filtros: string } & (
  { tipo: 'Excel' | 'CSV'; archivo: Blob; nombre: string } |
  { tipo: 'Vista PDF'; captura: Captura }
);
type Entrada = Informe & { fecha: Date };
const Contexto = createContext<{ entradas: Entrada[]; registrar: (v: Informe) => void; limpiar: () => void } | null>(null);

export function descargarArchivo(archivo: Blob, nombre: string) {
  const url = URL.createObjectURL(archivo);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function SesionReportes({ children }: { children: ReactNode }) {
  const [entradas, setEntradas] = useState<Entrada[]>([]);
  const registrar = useCallback((v: Informe) => {
    const entrada = { ...v, fecha: new Date() };
    setEntradas(prev => {
      let bytes = 0;
      const ultimas: Entrada[] = [];
      for (const e of [entrada, ...prev].slice(0, 10)) {
        bytes += e.tipo === 'Vista PDF'
          ? e.captura.archivos.reduce((total, foto) => total + (foto?.size ?? 0), 0)
          : e.archivo.size;
        if (ultimas.length && bytes > 128 * 1024 * 1024) break;
        ultimas.push(e);
      }
      return ultimas;
    });
  }, []);
  return <Contexto.Provider value={{ entradas, registrar, limpiar: () => setEntradas([]) }}>{children}</Contexto.Provider>;
}

export function useRegistrarInforme() {
  return useContext(Contexto)?.registrar;
}

export default function HistorialReportes() {
  const historial = useContext(Contexto);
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
