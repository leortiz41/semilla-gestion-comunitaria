import { useEffect, useState } from 'react';
import { Paisaje } from '../../componentes/documentos/PortadaInforme';

async function preparar(archivo: File) {
  if (!['image/jpeg','image/png','image/webp'].includes(archivo.type) || archivo.size > 10 * 1024 * 1024)
    throw Error('Elegí una foto JPG, PNG o WebP de hasta 10 MB.');
  const foto = await createImageBitmap(archivo);
  try {
    const lienzo = document.createElement('canvas');
    const escala = Math.min(1, 1600 / Math.max(foto.width, foto.height));
    lienzo.width = Math.max(1, Math.round(foto.width * escala));
    lienzo.height = Math.max(1, Math.round(foto.height * escala));
    const ctx = lienzo.getContext('2d');
    if (!ctx) throw Error('No se pudo preparar la imagen.');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, lienzo.width, lienzo.height);
    ctx.drawImage(foto, 0, 0, lienzo.width, lienzo.height);
    for (const calidad of [.9, .8, .68, .52, .38, .22]) {
      const dato = lienzo.toDataURL('image/jpeg', calidad);
      if (dato.startsWith('data:image/jpeg;base64,') && dato.length <= 560023) return dato;
    }
    throw Error('La imagen sigue siendo demasiado grande. Probá con una de menor resolución.');
  } finally { foto.close(); }
}

export default function ImagenPortada({ imagen, cambiar, bloqueado, procesando, alProcesar }: {
  imagen?: string | null; cambiar: (imagen: string | null) => void; bloqueado: boolean;
  procesando: boolean; alProcesar: (estado: boolean) => void;
}) {
  const [archivo, setArchivo] = useState<File>();
  const [error, setError] = useState('');
  useEffect(() => {
    if (!archivo) return;
    let vigente = true;
    alProcesar(true);
    preparar(archivo).then(valor => { if (vigente) cambiar(valor); })
      .catch(e => { if (vigente) setError(e instanceof DOMException ? 'No se pudo leer la imagen.' : e.message); })
      .finally(() => { if (vigente) { setArchivo(undefined); alProcesar(false); } });
    return () => { vigente = false; alProcesar(false); };
  }, [archivo, alProcesar, cambiar]);

  return <fieldset className="config-portada" disabled={bloqueado || procesando}>
    <legend>Imagen de portada de los reportes</legend>
    <p>Elegí una fotografía horizontal de uso institucional. Se recortará al centro según el tamaño del papel.</p>
    <div className="config-portada__muestra">
      {imagen ? <img src={imagen} alt="Vista previa del fondo elegido"/> : <Paisaje/>}
      <strong>Cartera de proyectos</strong>
    </div>
    <label>Seleccionar imagen
      <input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => {
        const foto = e.target.files?.[0];
        e.target.value = '';
        if (foto) { setError(''); setArchivo(foto); }
      }}/>
    </label>
    <small>JPG, PNG o WebP · Hasta 10 MB. Se optimiza antes de guardar.</small>
    {procesando && <p role="status">Preparando imagen…</p>}
    {error && <p role="alert">{error}</p>}
    {imagen && <button type="button" className="secondary-button" onClick={() => {
      setError(''); cambiar(null);
    }}>Restaurar paisaje de SEMILLA</button>}
  </fieldset>;
}
