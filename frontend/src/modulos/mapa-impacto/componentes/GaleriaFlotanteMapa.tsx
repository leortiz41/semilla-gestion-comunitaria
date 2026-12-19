import {useModalTeclado} from '../../../shared/componentes/modal-operativo/useModalTeclado';
import { createPortal } from 'react-dom';
import { Images, X } from 'lucide-react';
import FotografiaPrivadaMapa from './FotografiaPrivadaMapa';
import type { DetalleImpacto } from '../../../servicios/mapa-impacto/servicioMapaImpacto';

export default function GaleriaFlotanteMapa({
  token, proyectoId, fotos, cerrar,
}: {
  token: string;
  proyectoId: string;
  fotos: DetalleImpacto['evidencias'];
  cerrar: () => void;
}) {
  const modal=useModalTeclado({onCerrar:cerrar});
  const tituloId = 'mapa-impacto-galeria-titulo';

  return createPortal(
    <div className="mapa-impacto__galeria-flotante" onMouseDown={(evento) => {
      if (evento.target === evento.currentTarget) modal.cerrar();
    }}>
      <section ref={modal.ref} tabIndex={-1} className="mapa-impacto__galeria-flotante-panel" role="dialog"
        aria-modal="true" aria-labelledby={tituloId}>
        <header className="mapa-impacto__galeria-flotante-cabecera">
          <div>
            <h2 id={tituloId}><Images size={21} strokeWidth={1.8} aria-hidden="true" /> Evidencias del avance</h2>
            <p>{fotos.length} {fotos.length === 1 ? 'fotografía registrada' : 'fotografías registradas'}</p>
          </div>
          <button data-modal-foco type="button" onClick={modal.cerrar} aria-label="Cerrar galería">
            <X size={19} strokeWidth={1.8} aria-hidden="true" /> Cerrar
          </button>
        </header>
        <div className="mapa-impacto__galeria-flotante-lista">
          {fotos.map((foto, indice) => (
            <article className="mapa-impacto__galeria-flotante-item" key={foto.id}>
              <span className="mapa-impacto__galeria-flotante-indice">Fotografía {indice + 1}</span>
              <FotografiaPrivadaMapa token={token} proyectoId={proyectoId}
                evidenciaId={foto.id} titulo={foto.titulo || `Fotografía ${indice + 1}`} compacta />
            </article>
          ))}
        </div>
      </section>
    </div>,
    document.body,
  );
}
