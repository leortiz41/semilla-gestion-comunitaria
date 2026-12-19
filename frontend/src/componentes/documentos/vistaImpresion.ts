export type Vista = { titulo: string; css: string; contenido: HTMLElement };

export function mostrarVista(ventana: Window, vista: Vista) {
  ventana.opener = null;
  const doc = ventana.document;
  doc.documentElement.lang = 'es';
  doc.title = vista.titulo + ' | SEMILLA';
  const meta = doc.createElement('meta');
  meta.name = 'referrer';
  meta.content = 'no-referrer';
  const estilo = doc.createElement('style');
  estilo.textContent = vista.css;
  doc.head.append(meta, estilo);
  const copia = doc.importNode(vista.contenido, true);
  copia.removeAttribute('hidden');
  const barra = doc.createElement('nav');
  barra.className = 'documento-barra';
  const imprimir = doc.createElement('button');
  imprimir.type = 'button';
  imprimir.textContent = 'Imprimir / Guardar PDF';
  imprimir.disabled = true;
  imprimir.addEventListener('click', () => ventana.print());
  const cerrar = doc.createElement('button');
  cerrar.type = 'button';
  cerrar.textContent = 'Cerrar vista previa';
  cerrar.addEventListener('click', () => ventana.close());
  barra.append(imprimir, cerrar);
  doc.body.replaceChildren(barra, copia);
  ventana.focus();
  return Promise.all(Array.from(copia.querySelectorAll('img'), img => img.decode())).then(() => {
    if (!ventana.closed) imprimir.disabled = false;
    return !ventana.closed;
  }).catch(() => {
    if (!ventana.closed) {
      const aviso = doc.createElement('p');
      aviso.setAttribute('role', 'alert');
      aviso.textContent = 'No se pudieron cargar todas las imágenes. Cerrá y prepará nuevamente el documento.';
      barra.append(aviso);
    }
    return false;
  });
}

// Las URL de la galería caducan al cambiar la selección. Conservar los blobs
// solo en memoria y generar URL nuevas al volver a abrir una vista.
export async function capturarVista(vista: Vista) {
  const contenido = document.implementation.createHTMLDocument().importNode(vista.contenido, true);
  const imagenes = Array.from(contenido.querySelectorAll('img'));
  const archivos = await Promise.all(imagenes.map(async img => {
    const url = img.getAttribute('src');
    if (!url?.startsWith('blob:')) return null;
    img.removeAttribute('src');
    const respuesta = await fetch(url);
    if (!respuesta.ok) throw Error('Fotografía no disponible');
    return respuesta.blob();
  }));
  return { titulo: vista.titulo, css: vista.css, contenido, archivos };
}

export type Captura = Awaited<ReturnType<typeof capturarVista>>;

export function reabrirVista(captura: Captura) {
  const ventana = window.open('', '_blank');
  if (!ventana) throw Error('Permití las ventanas emergentes para abrir el informe.');
  const contenido = captura.contenido.cloneNode(true) as HTMLElement;
  const urls: string[] = [];
  contenido.querySelectorAll('img').forEach((img, i) => {
    const archivo = captura.archivos[i];
    if (archivo) {
      const url = URL.createObjectURL(archivo);
      urls.push(url);
      img.src = url;
    }
  });
  ventana.addEventListener('pagehide', () => urls.forEach(url => URL.revokeObjectURL(url)), { once: true });
  void mostrarVista(ventana, { ...captura, contenido });
  return ventana;
}
