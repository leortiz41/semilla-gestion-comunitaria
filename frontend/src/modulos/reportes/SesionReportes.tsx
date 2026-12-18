import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import type { Captura } from '../../componentes/documentos/vistaImpresion';

type Informe = { titulo: string; filtros: string } & (
  { tipo: 'Excel' | 'CSV'; archivo: Blob; nombre: string } |
  { tipo: 'Vista PDF'; captura: Captura }
);
export type Entrada = Informe & { fecha: Date };
const Contexto = createContext<{ entradas: Entrada[]; registrar: (v: Informe) => void; limpiar: () => void } | null>(null);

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

export function useHistorial() {
  return useContext(Contexto);
}
