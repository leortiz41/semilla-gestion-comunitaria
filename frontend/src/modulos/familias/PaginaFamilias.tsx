import { fetchConSesion } from '../../infraestructura/autenticacion/clienteSesion';
import {useModalTeclado} from '../../shared/componentes/modal-operativo/useModalTeclado';
import Boton from '../../shared/componentes/boton/Boton';
import TarjetaIndicador from '../../shared/componentes/tarjeta-indicador/TarjetaIndicador';
import {Users,ClipboardCheck,MapPin} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import ReferenteHogar,{referenteVacio,tiposReferente,type TipoReferente} from './componentes/referente-hogar/ReferenteHogar';
import {parametrosBusquedaFamilias,parametrosPosibleDuplicado} from './busquedaFamilias';
import EvaluacionFamilia from './EvaluacionFamilia';
import AsignacionViviendas from './AsignacionViviendas';
import '../../estilos/modulos/paginaModuloBase.css';
import '../../estilos/modulos/familias/familias.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

interface Comunidad {
  id: string;
  nombre: string;
  municipio: string;
}
interface Familia {
  id: string;
  comunidadId: string;
  comunidad: string;
  nombreReferencia: string;
  nombreHistorico: string | null;
  codigo: string;
  referenteId: string | null;
  referenteTipo: TipoReferente | null;
  numeroCasa: string | null;
  direccionReferencia: string | null;
  activo: boolean;
  integrantesRegistrados: number;
  evaluacionesRegistradas: number;
  actualizadoEn: string;
}
type DatosFamilia = {
  comunidadId: string;
  nombreReferencia: string;
  numeroCasa: string;
  direccionReferencia: string;
  activo: boolean;
};
const vacia: DatosFamilia = {
  comunidadId: '', nombreReferencia: '', numeroCasa: '', direccionReferencia: '', activo: true,
};

async function solicitar<T>(ruta: string, token: string, opciones: RequestInit = {}): Promise<T> {
  const respuesta = await fetchConSesion(`${API}/familias${ruta}`, {
    ...opciones,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...opciones.headers },
    cache: 'no-store',
  });
  if (!respuesta.ok) {
    const error = await respuesta.json().catch(() => ({})) as { message?: string };
    throw new Error(error.message || 'No fue posible completar la operación.');
  }
  return respuesta.status === 204 ? undefined as T : respuesta.json() as Promise<T>;
}

export default function PaginaFamilias({
  token, puedeGestionar, familiaInicial,
}: { token: string; puedeGestionar: boolean; familiaInicial?:{id:string;codigo:string} }) {
  const [familias, setFamilias] = useState<Familia[]>([]);
  const [comunidades, setComunidades] = useState<Comunidad[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [busqueda, setBusqueda] = useState(familiaInicial?.codigo??'');
  const [campo,setCampo]=useState(familiaInicial?'codigo':'todos');
  const [pagina,setPagina]=useState(1);
  const [resumen,setResumen]=useState({total:0,activas:0,evaluadas:0,comunidades:0,limite:24});
  const [referente,setReferente]=useState({...referenteVacio});
  const [comunidad, setComunidad] = useState('');
  const [estado, setEstado] = useState<'activas' | 'inactivas' | 'todas'>(familiaInicial?'todas':'activas');
  const [formulario, setFormulario] = useState<DatosFamilia | null>(null);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [confirmarEstado, setConfirmarEstado] = useState<Familia | null>(null);
  const [cambiandoEstado, setCambiandoEstado] = useState(false);
  const [errorEstado, setErrorEstado] = useState('');
  const [familiaPerfil, setFamiliaPerfil] = useState<Familia | null>(null);
  const [recarga, setRecarga] = useState(0);
  const [vista, setVista] = useState<'familias'|'asignaciones'>('familias');

  const modalEstado=useModalTeclado({abierto:Boolean(confirmarEstado)&&puedeGestionar,ocupado:cambiandoEstado,onCerrar:()=>setConfirmarEstado(null)});
  const modalFormulario=useModalTeclado({abierto:Boolean(formulario)&&puedeGestionar,ocupado:guardando,onCerrar:()=>setFormulario(null)});

  useEffect(() => {
    let vigente=true;
    solicitar<{comunidades:Comunidad[]}>('/comunidades',token).then(r=>{if(vigente)setComunidades(r.comunidades);}).catch((e:Error)=>{if(vigente)setError(e.message);});
    return ()=>{vigente=false;};
  },[token,recarga]);
  useEffect(() => {
    let vigente=true;
    setCargando(true);setError('');
    const espera=setTimeout(()=>{
      const params=parametrosBusquedaFamilias({q:busqueda,campo,estado,comunidadId:comunidad,pagina});
      solicitar<{familias:Familia[];total:number;activas:number;evaluadas:number;comunidades:number;limite:number}>(`/buscar?${params}`,token)
      .then(r=>{if(!vigente)return;setFamilias(r.familias);setResumen(r);
        if(pagina>1&&!r.familias.length)setPagina(1);})
      .catch((e:Error)=>{if(vigente){setError(e.message);setFamilias([]);}})
      .finally(()=>{if(vigente)setCargando(false);});
    },200);
    return ()=>{vigente=false;clearTimeout(espera);};
  },[token,recarga,busqueda,campo,estado,comunidad,pagina]);
  useEffect(()=>{
    if(!familiaInicial?.id)return;
    const control=new AbortController();
    solicitar<{familia:Familia}>(`/${encodeURIComponent(familiaInicial.id)}`,token,{signal:control.signal})
      .then(r=>{if(!control.signal.aborted)setFamiliaPerfil(r.familia);})
      .catch(()=>{if(!control.signal.aborted)setMensaje('La familia seleccionada ya no está disponible.');});
    return ()=>control.abort();
  },[familiaInicial?.id,token]);
  const visibles=cargando?[]:familias;

  function abrir(familia?: Familia) {
    setError('');
    setMensaje('');
    setEditandoId(familia?.id ?? null);
    setReferente({...referenteVacio});
    setFormulario(familia ? {
      comunidadId: familia.comunidadId,
      nombreReferencia: familia.nombreHistorico ?? '',
      numeroCasa: familia.numeroCasa ?? '',
      direccionReferencia: familia.direccionReferencia ?? '',
      activo: familia.activo,
    } : { ...vacia });
  }

  async function cambiarEstado() {
    if (!confirmarEstado || cambiandoEstado || !puedeGestionar) return;
    const familia = confirmarEstado;
    setCambiandoEstado(true);
    setErrorEstado('');
    setError('');
    setMensaje('');
    try {
      await solicitar<void>(`/${familia.id}/estado`, token, {
        method: 'PATCH', body: JSON.stringify({ activo: !familia.activo }),
      });
      setFamilias(actual => actual.map(f => f.id === familia.id ? { ...f, activo: !familia.activo } : f));
      setMensaje(familia.activo ? 'Familia desactivada. Su expediente e historial se conservan.' : 'Familia activada correctamente.');
      setConfirmarEstado(null);
      setRecarga(n => n + 1);
    } catch (fallo) {
      setErrorEstado(fallo instanceof Error ? fallo.message : 'No fue posible cambiar el estado.');
    } finally { setCambiandoEstado(false); }
  }

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!formulario || guardando) return;
    setGuardando(true);
    setError('');
    try {
      if(!editandoId){
        const params=parametrosPosibleDuplicado(referente,formulario.comunidadId);
        const coincidencias=await solicitar<{total:number}>(`/buscar?${params}`,token);
        if(coincidencias.total&&!window.confirm(`Hay ${coincidencias.total} expediente(s) con nombre similar en esta comunidad. ¿Registrar un hogar distinto?`))return;
      }
      await solicitar(editandoId ? `/${editandoId}` : '/identificacion', token, {
        method: editandoId ? 'PUT' : 'POST',
        body: JSON.stringify(editandoId?formulario:{...formulario,referente}),
      });
      setMensaje(editandoId ? 'Expediente actualizado correctamente.' : 'Familia registrada. Completá su evaluación y documentación antes de aprobar el apoyo.');
      setFormulario(null);
      setEditandoId(null);
      setPagina(1);setRecarga((n) => n + 1);
    } catch (fallo) {
      setError(fallo instanceof Error ? fallo.message : 'Error al guardar.');
    } finally { setGuardando(false); }
  }

  return (
    <section className="pagina-modulo familias-pagina" aria-labelledby="titulo-familias">
      <header className="pagina-modulo__encabezado">
        <p className="pagina-modulo__etiqueta">Gestión social · Expedientes familiares</p>
        <h1 id="titulo-familias" className="pagina-modulo__titulo">Familias beneficiarias</h1>
        <p className="pagina-modulo__descripcion">
          Consultá los hogares acompañados, sus integrantes y su historial. El registro inicial no implica aprobación de apoyo.
        </p>
      </header>

      <div className="familias-acciones" role="group" aria-label="Vistas de gestión familiar">
        <button type="button" aria-pressed={vista==='familias'} onClick={()=>setVista('familias')}>Familias</button>
        {puedeGestionar&&<button type="button" aria-pressed={vista==='asignaciones'} onClick={()=>setVista('asignaciones')}>Asignación de viviendas</button>}
      </div>
      {vista==='asignaciones'&&puedeGestionar?<AsignacionViviendas token={token} onTerminar={()=>setRecarga(n=>n+1)} />:<>
      <div className="familias-resumen" aria-label="Resumen de familias">
        <TarjetaIndicador etiqueta="Familias activas" valor={resumen.activas} tono="verde" icono={<Users size={19}/>} />
        <TarjetaIndicador etiqueta="Con evaluaciones" valor={resumen.evaluadas} tono="azul" icono={<ClipboardCheck size={19}/>} />
        <TarjetaIndicador etiqueta="Comunidades registradas" valor={resumen.comunidades} tono="naranja" icono={<MapPin size={19}/>} />
      </div>

      <div className="familias-barra">
        <label>Buscar por<select value={campo} onChange={e=>{setCampo(e.target.value);setPagina(1);}}>
          <option value="todos">Todos los datos</option><option value="referente">Nombre del referente</option><option value="apellido">Apellidos del referente</option><option value="integrante">Integrante del hogar</option><option value="codigo">Código de expediente</option>
        </select></label>
        <label htmlFor="familias-buscar">Buscar familia
          <input id="familias-buscar" type="search" maxLength={420} value={busqueda} onChange={(e) => {setBusqueda(e.target.value);setPagina(1);}}
            placeholder="Ej. María Hernández López" />
        </label>
        <label htmlFor="familias-filtrar-comunidad">Comunidad
          <select id="familias-filtrar-comunidad" value={comunidad} onChange={(e) => {setComunidad(e.target.value);setPagina(1);}}>
            <option value="">Todas</option>
            {comunidades.map((c) => <option key={c.id} value={c.id}>{c.nombre} · {c.municipio}</option>)}
          </select>
        </label>
        <label htmlFor="familias-filtrar-estado">Estado
          <select id="familias-filtrar-estado" value={estado} onChange={(e) => {setEstado(e.target.value as typeof estado);setPagina(1);}}>
            <option value="activas">Activas</option>
            <option value="inactivas">Inactivas</option>
            <option value="todas">Todas</option>
          </select>
        </label>
        {puedeGestionar && <Boton variante="primario" type="button" className="familias-boton-principal"
          onClick={() => abrir()}>+ Registrar familia</Boton>}
      </div>

      {mensaje && <p role="status" className="familias-aviso">{mensaje}</p>}
      {error && !formulario && <p role="alert" className="familias-error">{error}</p>}
      {cargando && <p role="status">Cargando expedientes familiares…</p>}
      {!cargando && !error && !visibles.length && (
        <div className="familias-vacio">No hay familias que coincidan con los filtros.</div>
      )}

      <div className="familias-lista" aria-label="Expedientes familiares">
        {visibles.map((familia) => (
          <article key={familia.id} className="familias-tarjeta">
            <header>
              <div>
                <span className="familias-tarjeta__etiqueta">{familia.codigo}</span>
                <h2>{familia.nombreReferencia}</h2>
                <p className="familias-nota">{familia.referenteTipo?`${tiposReferente[familia.referenteTipo]} · Referente del hogar`:'Sin referente asignado'}</p>
              </div>
              <span className={familia.activo ? 'familias-estado familias-estado--activo' : 'familias-estado'}>
                {familia.activo ? 'Activo' : 'Inactivo'}
              </span>
            </header>
            <p>{familia.comunidad} {familia.numeroCasa ? `· Casa ${familia.numeroCasa}` : ''}</p>
            {familia.direccionReferencia && <p className="familias-direccion">{familia.direccionReferencia}</p>}
            <dl>
              <div><dt>Integrantes registrados</dt><dd>{familia.integrantesRegistrados}</dd></div>
              <div><dt>Evaluaciones</dt><dd>{familia.evaluacionesRegistradas}</dd></div>
            </dl>
            <div className="familias-acciones">
              <Boton variante="informativo" type="button" onClick={() => setFamiliaPerfil(familia)}>Ver expediente</Boton>
              {puedeGestionar && <Boton variante="advertencia" type="button" onClick={() => abrir(familia)}>Editar datos generales</Boton>}
              {puedeGestionar && <Boton variante={familia.activo?'destructivo':'primario'} type="button" className={familia.activo ? 'familias-boton-desactivar' : 'familias-boton-activar'}
                onClick={() => { setErrorEstado(''); setConfirmarEstado(familia); }}>
                {familia.activo ? 'Desactivar familia' : 'Activar familia'}
              </Boton>}
            </div>
          </article>
        ))}
      </div>

      {!cargando&&!error&&resumen.total>0&&<nav className="familias-acciones familias-paginacion" aria-label="Paginación de familias">
        <span role="status">{resumen.total} expedientes · Página {pagina} de {Math.max(1,Math.ceil(resumen.total/resumen.limite))}</span>
        <Boton disabled={pagina===1} onClick={()=>setPagina(n=>n-1)}>Anterior</Boton>
        <Boton disabled={pagina*resumen.limite>=resumen.total} onClick={()=>setPagina(n=>n+1)}>Siguiente</Boton>
      </nav>}
      {familiaPerfil && (
        <EvaluacionFamilia key={familiaPerfil.id} token={token}
          familiaId={familiaPerfil.id} comunidadId={familiaPerfil.comunidadId} datosGenerales={familias.find(f=>f.id===familiaPerfil.id)??familiaPerfil}
          nombreFamilia={familias.find(f=>f.id===familiaPerfil.id)?.nombreReferencia??familiaPerfil.nombreReferencia} puedeGestionar={puedeGestionar}
          onCerrar={() => setFamiliaPerfil(null)} onActualizacion={() => setRecarga((n) => n + 1)} />
      )}
      </>}
      {confirmarEstado && puedeGestionar && (
        <div className="familias-modal-fondo" role="presentation">
          <section ref={modalEstado.ref} tabIndex={-1} className="familias-modal" role="dialog" aria-modal="true" aria-labelledby="familias-estado-titulo">
            <h2 id="familias-estado-titulo">{confirmarEstado.activo ? 'Desactivar familia' : 'Activar familia'}</h2>
            <p>¿Confirmás el cambio de estado de <strong>{confirmarEstado.nombreReferencia}</strong>?</p>
            <p className="familias-nota">Se conservarán su expediente, integrantes, documentos, evaluaciones y asignaciones existentes.</p>
            {errorEstado && <p role="alert" className="familias-error">{errorEstado}</p>}
            <footer>
              <Boton variante="secundario" type="button" data-modal-foco disabled={cambiandoEstado} onClick={modalEstado.cerrar}>Cancelar</Boton>
              <Boton variante={confirmarEstado.activo?'destructivo':'primario'} type="button" disabled={cambiandoEstado}
                className={confirmarEstado.activo ? 'familias-boton-desactivar' : 'familias-boton-principal'}
                onClick={() => void cambiarEstado()}>
                {cambiandoEstado ? 'Guardando…' : confirmarEstado.activo ? 'Desactivar' : 'Activar'}
              </Boton>
            </footer>
          </section>
        </div>
      )}
      {formulario && puedeGestionar && (
        <div className="familias-modal-fondo" role="presentation"
          onMouseDown={(e) => { if (e.target === e.currentTarget) modalFormulario.cerrar(); }}>
          <section ref={modalFormulario.ref} tabIndex={-1} className="familias-modal" role="dialog" aria-modal="true" aria-labelledby="familias-form-titulo">
            <header>
              <div>
                <span className="familias-tarjeta__etiqueta">Ficha inicial</span>
                <h2 id="familias-form-titulo">{editandoId ? 'Editar familia' : 'Registrar familia'}</h2>
              </div>
              <Boton variante="secundario" tamano="icono" type="button" onClick={modalFormulario.cerrar} disabled={guardando}
                aria-label="Cerrar formulario">✕</Boton>
            </header>
            <form onSubmit={(e) => void guardar(e)}>
              <label>Comunidad *
                <select required value={formulario.comunidadId} onChange={(e) =>
                  setFormulario({ ...formulario, comunidadId: e.target.value })}>
                  <option value="">Seleccionar comunidad</option>
                  {comunidades.map((c) => <option key={c.id} value={c.id}>{c.nombre} · {c.municipio}</option>)}
                </select>
              </label>
              {!editandoId&&<ReferenteHogar datos={referente} onChange={setReferente}/>}
              {editandoId&&<p className="familias-nota">Para cambiar el referente, abrí el expediente y elegí un integrante del hogar.</p>}
              <label>Nombre histórico del hogar (opcional)
                <input maxLength={180} value={formulario.nombreReferencia}
                  onChange={(e) => setFormulario({ ...formulario, nombreReferencia: e.target.value })}
                  placeholder="Ej. Familia Hernández" />
              </label>
              <label>Número de vivienda / casa
                <input maxLength={30} value={formulario.numeroCasa}
                  onChange={(e) => setFormulario({ ...formulario, numeroCasa: e.target.value })}
                  placeholder="Si está asignado" />
              </label>
              <label>Dirección o referencia del domicilio
                <textarea rows={3} maxLength={1200} value={formulario.direccionReferencia}
                  onChange={(e) => setFormulario({ ...formulario, direccionReferencia: e.target.value })} />
              </label>
              {error&&<p role="alert" className="familias-error">{error}</p>}
              <p className="familias-nota">No ingresés números de identidad ni documentos personales en observaciones. La documentación tendrá una sección protegida.</p>
              <footer>
                <Boton variante="secundario" type="button" onClick={modalFormulario.cerrar} disabled={guardando}>Cancelar</Boton>
                <Boton variante="primario" type="submit" className="familias-boton-principal" disabled={guardando}>
                  {guardando ? 'Guardando…' : 'Guardar expediente'}
                </Boton>
              </footer>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}
