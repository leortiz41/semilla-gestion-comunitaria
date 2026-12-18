import {esFotoExpediente as esFoto,validarArchivoExpediente} from './archivosExpediente';
import Boton from '../../shared/componentes/boton/Boton';
import { useEffect, useState } from 'react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
type Categoria = { codigo: string; nombre: string };
type Documento = {
  id: string;
  perfilId: string | null;
  tipoDocumento: string;
  nombreArchivo: string;
  tipoMime: string;
  tamanoBytes: number;
  estado: 'PENDIENTE' | 'APROBADO' | 'RECHAZADO';
  observaciones: string | null;
  creadoEn: string;
  revisadoEn: string | null;
};
async function solicitar<T>(token: string, ruta: string, opciones: RequestInit = {}): Promise<T> {
  const respuesta = await fetch(`${API}/familias${ruta}`, {
    ...opciones,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...opciones.headers },
    cache: 'no-store',
  });
  if (!respuesta.ok) {
    const fallo = await respuesta.json().catch(() => ({})) as { message?: string };
    throw new Error(fallo.message || 'Error consultando documentos familiares.');
  }
  return respuesta.json() as Promise<T>;
}
const estados: Record<Documento['estado'], string> = {
  PENDIENTE: 'Pendiente de revisión',
  APROBADO: 'Aprobado',
  RECHAZADO: 'Rechazado',
};

export default function DocumentosFamilia({
  token, familiaId, puedeGestionar, vista,
}: { token: string; familiaId: string; puedeGestionar: boolean; vista:'documentos'|'fotografias' }) {
  const [documentos, setDocumentos] = useState<Documento[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [cargando, setCargando] = useState(true);
  const [procesandoId, setProcesandoId] = useState<string | null>(null);
  const [motivos, setMotivos] = useState<Record<string, string>>({});
  const [recarga, setRecarga] = useState(0);
  const [categoria,setCategoria]=useState('TENENCIA_TERRENO');
  const [archivo,setArchivo]=useState<File|null>(null);
  const [cargandoArchivo,setCargandoArchivo]=useState(false);
  const [previews,setPreviews]=useState<Record<string,string>>({});
  const [inputVersion,setInputVersion]=useState(0);
  const fotos=vista==='fotografias';
  const opciones=categorias.filter(c=>esFoto(c.codigo)===fotos);
  const visibles=documentos.filter(d=>esFoto(d.tipoDocumento)===fotos);
  const categoriaVigente=opciones.some(c=>c.codigo===categoria)?categoria:(fotos?'FOTO_FAMILIA':'TENENCIA_TERRENO');
  useEffect(()=>{setArchivo(null);setPreviews({});setInputVersion(n=>n+1);},[vista,familiaId]);
  async function cargar(e:React.FormEvent){
    e.preventDefault();if(!archivo||cargandoArchivo)return;
    const fallo=validarArchivoExpediente(archivo,categoriaVigente);if(fallo){setError(fallo);return;}
    setCargandoArchivo(true);setError('');setMensaje('');
    try{await solicitar(token,`/${familiaId}/documentos?${new URLSearchParams({tipo:categoriaVigente})}`,{method:'POST',body:archivo,headers:{'Content-Type':archivo.type}});
      setMensaje('Archivo guardado en el expediente privado, pendiente de revisión.');setArchivo(null);setInputVersion(n=>n+1);setRecarga(n=>n+1);
    }catch(e){setError(e instanceof Error?e.message:'No fue posible subir el archivo.');}finally{setCargandoArchivo(false);}
  }

  useEffect(() => {
    let vigente = true;
    setCargando(true);
    setError('');
    Promise.all([
      solicitar<{ documentos: Documento[] }>(token, `/${familiaId}/documentos`),
      solicitar<{ categorias: Categoria[] }>(token, '/documentos/categorias'),
    ]).then(([docs, tipos]) => {
      if (!vigente) return;
      setDocumentos(docs.documentos);
      setCategorias(tipos.categorias);
    }).catch((fallo: Error) => {
      if (vigente) setError(fallo.message);
    }).finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, [token, familiaId, recarga]);

  const tipo = (codigo: string) => categorias.find((item) => item.codigo === codigo)?.nombre || codigo;
  async function abrirDocumento(id: string) {
    if (procesandoId) return;
    setProcesandoId(id);
    setError('');
    try {
      const { url } = await solicitar<{ url: string }>(token, `/${familiaId}/documentos/${id}/descarga`);
      // Solo abrir una URL generada por la API de la misma sesión, no permitir enlaces guardados en el navegador.
      const parsed = new URL(url);
      if (parsed.protocol !== 'https:') throw new Error('Enlace privado no seguro.');
      setPreviews(actual=>({...actual,[id]:url}));
    } catch (fallo) {
      setError(fallo instanceof Error ? fallo.message : 'No se pudo abrir el archivo.');
    } finally { setProcesandoId(null); }
  }

  async function revisar(id: string, estado: 'APROBADO' | 'RECHAZADO') {
    if (procesandoId) return;
    setProcesandoId(id);
    setError('');
    setMensaje('');
    try {
      await solicitar(token, `/${familiaId}/documentos/${id}/revisar`, {
        method: 'POST',
        body: JSON.stringify({ estado, motivo: motivos[id]?.trim() || '' }),
      });
      setMensaje(estado === 'APROBADO' ? 'Documento aprobado.' : 'Documento rechazado con motivo.');
      setRecarga((n) => n + 1);
    } catch (fallo) {
      setError(fallo instanceof Error ? fallo.message : 'No se pudo revisar el archivo.');
    } finally { setProcesandoId(null); }
  }

  return (
    <section className="familias-documentos-aviso" aria-label={fotos?"Fotografías privadas":"Expediente documental privado"}>
      <h3>{fotos?'Evidencia fotográfica del hogar':'Documentación acreditativa — PDF'}</h3>
      <p>{fotos?'Conservá fotografías de la familia y de la vivienda en su condición actual. Confirmá su autorización antes de subirlas.':'Adjuntá el documento que respalda la propiedad o tenencia del solar donde vive la familia.'} Solo el equipo autorizado puede consultar estos archivos.</p>
      <div className="familias-evidencia-resumen">{(fotos?['FOTO_FAMILIA','FOTO_VIVIENDA_ACTUAL']:['TENENCIA_TERRENO']).map(c=>{
        const docs=documentos.filter(d=>d.tipoDocumento===c);
        return <div key={c}><strong>{tipo(c)}</strong><span>{docs.some(d=>d.estado==='APROBADO')?'Respaldo revisado':docs.some(d=>d.estado==='PENDIENTE')?'Pendiente de revisión':docs.length?'Requiere nuevo respaldo':'Sin archivo adjunto'}</span></div>;
      })}</div>
      {puedeGestionar&&<form className="familias-evaluacion familias-carga-archivo" onSubmit={cargar}>
        <label>Categoría<select disabled={cargando||cargandoArchivo} value={categoriaVigente} onChange={e=>{setCategoria(e.target.value);setArchivo(null);setInputVersion(n=>n+1);}}>{opciones.map(c=><option key={c.codigo} value={c.codigo}>{c.nombre}</option>)}</select></label>
        <label>{fotos?'Seleccionar fotografía':'Seleccionar documento PDF'}<input key={inputVersion} type="file" required disabled={cargandoArchivo} accept={fotos?'image/jpeg,image/png,image/webp':'application/pdf'} onChange={e=>setArchivo(e.target.files?.[0]??null)}/></label>
        <span className="familias-nota">Máximo 10 MB por archivo. {fotos?'JPG, PNG o WebP.':'PDF.'}</span>
        <Boton variante="primario" type="submit" ocupado={cargandoArchivo} disabled={!archivo||cargando||!opciones.length}>Subir {fotos?'fotografía':'documento'}</Boton>
      </form>}
      {error && <p role="alert" className="familias-error">{error}</p>}
      {mensaje && <p role="status" className="familias-aviso">{mensaje}</p>}
      {cargando && <p role="status">Consultando documentos…</p>}
      {!cargando && !visibles.length && (
        <p>Todavía no hay archivos de esta sección.</p>
      )}
      <div className="familias-lista">
        {visibles.map((doc) => (
          <article className="familias-tarjeta" key={doc.id}>
            <header>
              <div>
                <span className="familias-tarjeta__etiqueta">{tipo(doc.tipoDocumento)}</span>
                <h4>{doc.nombreArchivo}</h4>
              </div>
              <span className="familias-estado">{estados[doc.estado]}</span>
            </header>
            <p>{(doc.tamanoBytes / 1024 / 1024).toFixed(2)} MB · {new Date(doc.creadoEn).toLocaleDateString('es-HN')}</p>
            {doc.observaciones && <p>Observaciones de revisión: {doc.observaciones}</p>}
            <div className="familias-acciones">
              <Boton variante="informativo" type="button" disabled={procesandoId !== null}
                onClick={() => void abrirDocumento(doc.id)}>{previews[doc.id]?'Renovar acceso':fotos?'Ver fotografía':'Preparar PDF'}</Boton>
              {previews[doc.id]&&<a href={previews[doc.id]} target="_blank" rel="noopener noreferrer">Abrir {fotos?'imagen':'PDF'} en otra pestaña</a>}
            </div>
            {fotos&&previews[doc.id]&&<img className="familias-foto-expediente" src={previews[doc.id]} referrerPolicy="no-referrer" alt={tipo(doc.tipoDocumento)} onError={()=>{setPreviews(a=>{const b={...a};delete b[doc.id];return b;});setError('El acceso temporal a la fotografía venció o no está disponible. Volvé a abrirla.');}}/>}
            {puedeGestionar && doc.estado === 'PENDIENTE' && (
              <div className="familias-documentos-revision">
                <label>Motivo u observación
                  <textarea maxLength={2000} value={motivos[doc.id] ?? ''} rows={2}
                    onChange={(e) => setMotivos((actual) => ({ ...actual, [doc.id]: e.target.value }))} />
                </label>
                <div className="familias-acciones">
                  <Boton variante="primario" type="button" disabled={procesandoId !== null}
                    onClick={() => void revisar(doc.id, 'APROBADO')}>Aprobar respaldo</Boton>
                  <Boton variante="destructivo" type="button" disabled={procesandoId !== null || !motivos[doc.id]?.trim()}
                    onClick={() => void revisar(doc.id, 'RECHAZADO')}>Rechazar con motivo</Boton>
                </div>
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
