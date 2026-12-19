import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ErrorApi, obtenerActividadesProyecto, obtenerProyectosAdministrativos, renovarSesion, registrarAvanceActividadProyecto, type UsuarioSesion } from '../../lib/api';
import { bloquearAccesoOffline, cifrarTrabajo, descifrarTrabajo, derivarClave, escribirBoveda, leerBoveda, mismaCuenta, puedeRegistrarOffline, VIGENCIA_OFFLINE_MS,
  type RegistroBoveda, type TrabajoOffline, type BorradorOffline } from '../../infraestructura/offline/boveda';
import { construirBorrador, puedePrepararTrabajoOffline, procesarPendientes } from '../../infraestructura/offline/borradores';
import './trabajoOffline.css';

type Props = { usuario: UsuarioSesion | null; token: string | null; alVolver: () => void };
const camposVacios = () => { const d = new Date(); return { fecha: d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0'), valor: '', descripcion: '', observaciones: '' }; };

export default function PaginaTrabajoOffline({ usuario, token, alVolver }: Props) {
  const [registro, setRegistro] = useState<RegistroBoveda>();
  const [trabajo, setTrabajo] = useState<TrabajoOffline>();
  const [clave, setClave] = useState<CryptoKey>();
  const [frase, setFrase] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [cargando, setCargando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [enLinea, setEnLinea] = useState(navigator.onLine);
  const [aviso, setAviso] = useState('');
  const [error, setError] = useState('');
  const [proyectos, setProyectos] = useState<{ id: string; nombre: string }[]>([]);
  const [proyectoId, setProyectoId] = useState('');
  const [actividadId, setActividadId] = useState('');
  const [campos, setCampos] = useState(camposVacios);
  const bloqueo = useRef(false);
  const autoSync = useRef(false);
  const actividad = trabajo?.actividades.find(a => a.id === actividadId);
  const pendientes = trabajo?.borradores.filter(b => b.estado === 'PENDIENTE').length ?? 0;
  const autorizado = puedePrepararTrabajoOffline(usuario);
  const [dispositivosPreparados, setDispositivosPreparados] = useState(false);
  useEffect(() => {
    const sw = navigator.serviceWorker;
    if (!sw) return;
    let canal: MessageChannel | undefined;
    const comprobar = () => {
      canal?.port1.close();
      setDispositivosPreparados(false);
      if (!sw.controller) return;
      canal = new MessageChannel();
      canal.port1.onmessage = e => setDispositivosPreparados(e.data?.preparado === true);
      sw.controller.postMessage({ tipo: 'SEMILLA_PWA_ESTADO' }, [canal.port2]);
    };
    comprobar(); sw.addEventListener('controllerchange', comprobar);
    return () => { canal?.port1.close(); sw.removeEventListener('controllerchange', comprobar); };
  }, []);
  useEffect(() => {
    let vigente = true;
    leerBoveda().then(r => { if (vigente) setRegistro(r); }).catch(() => {
      if (vigente) setError('No se pudo abrir el almacenamiento local. Revisá la configuración del navegador.');
    }).finally(() => { if (vigente) setCargando(false); });
    const conectado = () => { setEnLinea(true); autoSync.current = false; };
    const desconectado = () => { setEnLinea(false); autoSync.current = false; };
    window.addEventListener('online', conectado);
    window.addEventListener('offline', desconectado);
    return () => { vigente = false; window.removeEventListener('online', conectado); window.removeEventListener('offline', desconectado); };
  }, []);
  useEffect(() => {
    if (!token || !autorizado || !enLinea) return;
    let vigente = true;
    obtenerProyectosAdministrativos(token).then(({ proyectos }) => {
      if (vigente) setProyectos(proyectos.filter(p => !['FINALIZADO', 'CANCELADO'].includes(p.estado)).map(p => ({ id: p.id, nombre: p.nombre })));
    }).catch(() => { if (vigente) setAviso('No fue posible descargar los proyectos. Podés continuar con una jornada ya preparada.'); });
    return () => { vigente = false; };
  }, [token, autorizado, enLinea]);

  // No se conserva la clave en el navegador al cerrar o bloquear la vista.
  function bloquear() { setClave(undefined); setTrabajo(undefined); setFrase(''); setConfirmacion(''); setCampos(camposVacios()); setActividadId(''); autoSync.current = false; }
  useEffect(() => {
    if (trabajo && usuario && (!mismaCuenta(trabajo, usuario) || !autorizado)) { bloquear(); setError('La jornada se bloqueó por cambio de cuenta o permisos.'); }
  }, [usuario, autorizado, trabajo]);
  async function ejecutar(accion: () => Promise<void>) {
    if (bloqueo.current) return;
    bloqueo.current = true; setOcupado(true); setError(''); setAviso('');
    try { await accion(); } catch (e) { setError(e instanceof Error ? e.message : 'No fue posible completar la operación.'); }
    finally { bloqueo.current = false; setOcupado(false); }
  }
  async function guardar(nuevo: TrabajoOffline, r: RegistroBoveda, k: CryptoKey, habilitado = r.habilitado) {
    const actualizado = await escribirBoveda(await cifrarTrabajo(nuevo, k, r.salt), r.revision, habilitado);
    setRegistro(actualizado); setTrabajo(nuevo);
    return actualizado;
  }
  async function desbloquear(e: FormEvent) {
    e.preventDefault();
    await ejecutar(async () => {
      if (!registro) return;
      const actual = await leerBoveda();
      if (!actual) throw new Error('La jornada no está disponible.');
      let k: CryptoKey, t: TrabajoOffline;
      try { k = await derivarClave(frase, actual.salt); t = await descifrarTrabajo(actual, k); }
      catch { throw new Error('La frase es incorrecta o la jornada no se puede recuperar.'); }
      finally { setFrase(''); }
      if (usuario && !mismaCuenta(t, usuario)) throw new Error('Esta jornada pertenece a otra cuenta u organización.');
      if (!usuario && enLinea) {
        // navigator.onLine puede indicar una red local sin salida a Internet. No se confunde un 401 con falta de red.
        try {
          const sesion = await renovarSesion();
          if (!mismaCuenta(t, sesion.usuario) || !puedePrepararTrabajoOffline(sesion.usuario)) throw new Error('La sesión no corresponde a la cuenta original.');
        } catch (e) {
          if (!(e instanceof TypeError) && !(e instanceof ErrorApi && e.status >= 500)) throw e;
          if (!puedeRegistrarOffline(t, actual.habilitado)) throw new Error('La autorización local venció o fue bloqueada. Conectate e iniciá sesión con la cuenta original.');
        }
      } else if (!enLinea && !puedeRegistrarOffline(t, actual.habilitado)) {
        throw new Error('La autorización local venció o fue bloqueada. Conectate e iniciá sesión con la cuenta original.');
      } else if (usuario && !autorizado) throw new Error('Tu cuenta no tiene permisos para preparar jornadas de Campo.');
      setRegistro(actual); setTrabajo(t); setClave(k); autoSync.current = false;
    });
  }
  async function preparar(e: FormEvent) {
    e.preventDefault();
    await ejecutar(async () => {
      if (!enLinea || !token || !usuario || !autorizado) throw new Error('Necesitás una sesión de Campo activa y conexión.');
      if (!dispositivosPreparados) throw new Error('La PWA todavía no está preparada. Abrí la versión instalada o recargá después de que termine su instalación.');
      if (!proyectoId) throw new Error('Seleccioná un proyecto.');
      if (registro && (!trabajo || !clave || trabajo.borradores.some(b => b.estado === 'PENDIENTE' || b.estado === 'REVISAR'))) throw new Error('Sincronizá o revisá los borradores antes de preparar otra jornada.');
      if (!registro && (frase.length < 12 || frase !== confirmacion)) throw new Error('Elegí una frase distinta de tu contraseña, de al menos 12 caracteres, y confirmala.');
      const proyecto = proyectos.find(p => p.id === proyectoId);
      if (!proyecto) throw new Error('Proyecto no disponible.');
      const { actividades } = await obtenerActividadesProyecto(token, proyecto.id);
      const asignadas = actividades.filter(a => a.responsableAsignadoId === usuario.id && !['COMPLETADA', 'CANCELADA'].includes(a.estado))
        .map(a => ({ id: a.id, nombre: a.nombre, metaCantidad: a.metaCantidad, unidadMedida: a.unidadMedida }));
      if (!asignadas.length) throw new Error('No tenés actividades abiertas asignadas en este proyecto.');
      const nuevo: TrabajoOffline = { usuarioId: usuario.id, organizacionId: usuario.organizacion.id, proyectoId: proyecto.id,
        proyecto: proyecto.nombre, actividades: asignadas, venceEn: Date.now() + VIGENCIA_OFFLINE_MS, borradores: [] };
      const salt = registro?.salt ?? crypto.getRandomValues(new Uint8Array(16));
      const k = clave ?? await derivarClave(frase, salt);
      const r = await escribirBoveda(await cifrarTrabajo(nuevo, k, salt), registro?.revision ?? null, true);
      setRegistro(r); setTrabajo(nuevo); setClave(k); setFrase(''); setConfirmacion(''); setActividadId(''); setCampos(camposVacios());
      setAviso('Jornada preparada durante 24 horas. Podés desconectarte y registrar avances.');
      // La persistencia no está garantizada; no se almacenan tokens ni credenciales.
      void navigator.storage?.persist?.().catch(() => false);
    });
  }
  async function guardarBorrador(e: FormEvent) {
    e.preventDefault();
    await ejecutar(async () => {
      if (!trabajo || !registro || !clave || !actividad || !puedeRegistrarOffline(trabajo, registro.habilitado)) throw new Error('Prepará una jornada vigente antes de registrar avances.');
      if (trabajo.borradores.length >= 100 || trabajo.borradores.filter(b => b.estado === 'PENDIENTE' || b.estado === 'REVISAR').length >= 50) throw new Error('Sincronizá los pendientes y prepará otra jornada antes de añadir más registros.');
      const datos = construirBorrador(actividad, campos, crypto.randomUUID());
      const borrador: BorradorOffline = { actividadId: actividad.id, datos, estado: 'PENDIENTE' };
      await guardar({ ...trabajo, borradores: [...trabajo.borradores, borrador] }, registro, clave);
      setCampos(camposVacios()); setAviso('Avance guardado de forma local. Todavía no está registrado en el servidor.');
      autoSync.current = false;
    });
  }
  async function sincronizar() {
    if (!enLinea || !trabajo || !registro || !clave || !pendientes) return;
    await ejecutar(async () => {
      // Renovar antes de escribir: el servidor debe validar permisos y cuenta vigentes.
      const sesion = await renovarSesion();
      if (!mismaCuenta(trabajo, sesion.usuario) || !puedePrepararTrabajoOffline(sesion.usuario)) {
        await bloquearAccesoOffline(); bloquear();
        throw new Error('La sesión no corresponde a la cuenta original o ya no tiene permisos. Los pendientes siguen cifrados.');
      }
      let r = registro;
      if ((await leerBoveda())?.revision !== r.revision) throw new Error('Otra ventana modificó la jornada. Bloqueá y volvé a abrir.');
      const { actividades } = await obtenerActividadesProyecto(sesion.accessToken, trabajo.proyectoId);
      const asignadas = new Set(actividades.filter(a => a.responsableAsignadoId === sesion.usuario.id && !['COMPLETADA','CANCELADA'].includes(a.estado)).map(a => a.id));
      const resultado = await procesarPendientes(trabajo, asignadas,
        b => registrarAvanceActividadProyecto(sesion.accessToken, trabajo.proyectoId, b.actividadId, b.datos),
        async actual => { r = await guardar(actual, r, clave); },
        e => e instanceof ErrorApi && [400, 403, 404, 409, 422].includes(e.status));
      if (resultado.revisionPendiente) setError('Un avance necesita revisión en Proyectos. No se duplicará ni se descartará automáticamente.');
      setAviso('Sincronización procesada. Los registros confirmados están como borradores en Proyectos.');
    });
  }
  async function resolverManual(b: BorradorOffline) {
    if (!enLinea || !trabajo || !registro || !clave || b.estado !== 'REVISAR') return;
    if (!window.confirm('¿Ya revisaste el historial en Proyectos y resolviste este caso? Esto no confirma un envío al servidor, solo cierra la revisión local.')) return;
    await ejecutar(async () => {
      const sesion = await renovarSesion();
      if (!mismaCuenta(trabajo, sesion.usuario) || !puedePrepararTrabajoOffline(sesion.usuario)) throw new Error('Necesitás la cuenta original con permisos vigentes.');
      await guardar({ ...trabajo, borradores: trabajo.borradores.map(x => x.datos.claveIdempotencia === b.datos.claveIdempotencia ? { ...x, estado: 'REVISADO' } : x) }, registro, clave);
      setAviso('Caso revisado manualmente. No se ha marcado como sincronizado.');
    });
  }
  useEffect(() => {
    if (enLinea && trabajo && clave && pendientes && !ocupado && !autoSync.current) {
      autoSync.current = true;
      void sincronizar();
    }
    // La sincronización se dispara una vez al abrir, guardar o recuperar conexión.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enLinea, trabajo, clave, pendientes, ocupado]);

  return <section className="offline-jornada">
    <header><div><h1>Trabajo de campo sin conexión</h1><p>Registrá avances de tus actividades asignadas y sincronizalos cuando recuperés Internet.</p></div>
      <button type="button" className="secondary-button" disabled={ocupado} onClick={() => { bloquear(); alVolver(); }}>Volver a SEMILLA</button></header>
    <div className="offline-estado" role="status">{enLinea ? '● En línea' : '● Sin conexión'} · {ocupado ? 'Procesando…' : trabajo ? pendientes + ' pendientes de sincronización' : registro ? 'Jornada bloqueada' : 'Sin jornada preparada'}</div>
    {error && <div className="notice error" role="alert">{error}</div>}{aviso && <div className="notice" role="status">{aviso}</div>}
    {cargando ? <p>Cargando jornada…</p> : registro && !trabajo ? <form onSubmit={desbloquear} className="offline-tarjeta">
      <h2>Abrir jornada guardada</h2><label>Frase de acceso offline<input type="password" autoComplete="off" required value={frase} onChange={e => setFrase(e.target.value)} /></label>
      <button className="primary-button" disabled={ocupado}>Desbloquear jornada</button>
    </form> : <>
      {autorizado && enLinea && (!registro || (trabajo && trabajo.borradores.every(b => b.estado === 'SINCRONIZADO' || b.estado === 'REVISADO'))) && <form onSubmit={preparar} className="offline-tarjeta">
        <h2>{registro ? 'Preparar otra jornada' : 'Preparar jornada sin conexión'}</h2>
        <p>Descarga únicamente las actividades asignadas del proyecto. La autorización local dura 24 horas.</p>{!dispositivosPreparados && <p role="status">Preparando la versión instalable. Si no termina, abrí SEMILLA desde la PWA o recargá la página.</p>}
        <label>Proyecto<select value={proyectoId} required onChange={e => setProyectoId(e.target.value)}><option value="">Seleccioná un proyecto</option>{proyectos.map(p => <option key={p.id} value={p.id}>{p.nombre}</option>)}</select></label>
        {!registro && <><label>Frase offline (mínimo 12 caracteres, distinta de tu contraseña)<input type="password" autoComplete="new-password" minLength={12} required value={frase} onChange={e => setFrase(e.target.value)} /></label>
          <label>Confirmar frase offline<input type="password" autoComplete="new-password" required value={confirmacion} onChange={e => setConfirmacion(e.target.value)} /></label>
          <p>Guardá esta frase en un lugar seguro. No se puede recuperar, y borrar los datos del navegador elimina los pendientes.</p></>}
        <button className="primary-button" disabled={ocupado || !dispositivosPreparados}>Descargar actividades y preparar</button>
      </form>}
      {!registro && (!autorizado || !enLinea) && <p>Primero iniciá sesión como Campo con Internet y prepará tu jornada desde Proyectos.</p>}
      {trabajo && registro && <><div className="offline-tarjeta"><h2>{trabajo.proyecto}</h2>
        <p>{trabajo.actividades.length} actividades asignadas · Disponible hasta {new Date(trabajo.venceEn).toLocaleString()}</p>
        <button className="secondary-button" disabled={ocupado} onClick={bloquear}>Bloquear jornada</button>
        <button className="primary-button" disabled={!enLinea || !pendientes || ocupado} onClick={() => { autoSync.current = true; void sincronizar(); }}>Sincronizar pendientes</button></div>
        {puedeRegistrarOffline(trabajo, registro.habilitado) ? <form onSubmit={guardarBorrador} className="offline-tarjeta">
          <h2>Nuevo borrador de avance</h2>
          <label>Actividad<select required value={actividadId} onChange={e => { setActividadId(e.target.value); setCampos(c => ({ ...c, valor: '' })); }}><option value="">Seleccioná una actividad</option>{trabajo.actividades.map(a => <option key={a.id} value={a.id}>{a.nombre}</option>)}</select></label>
          <label>Fecha<input type="date" required value={campos.fecha} onChange={e => setCampos(c => ({ ...c, fecha: e.target.value }))} /></label>
          {actividad && <label>{actividad.metaCantidad === null ? 'Porcentaje de avance (%)' : 'Cantidad reportada (' + (actividad.unidadMedida ?? 'unidades') + ')'}<input type="number" required min={actividad.metaCantidad === null ? 0 : 0.001} max={actividad.metaCantidad === null ? 100 : undefined} step={actividad.metaCantidad === null ? 0.01 : 0.001} value={campos.valor} onChange={e => setCampos(c => ({ ...c, valor: e.target.value }))} /></label>}
          <label>Descripción<textarea required maxLength={3000} value={campos.descripcion} onChange={e => setCampos(c => ({ ...c, descripcion: e.target.value }))} /></label>
          <label>Observaciones / justificación<textarea required={actividad?.metaCantidad === null} maxLength={3000} value={campos.observaciones} onChange={e => setCampos(c => ({ ...c, observaciones: e.target.value }))} /></label>
          <button className="primary-button" disabled={ocupado || !actividad}>Guardar borrador local</button>
          <p>Las fotografías y el envío a revisión se completan en Proyectos cuando tengas Internet.</p>
        </form> : <p>La jornada venció o fue bloqueada. Sincronizá los pendientes con la cuenta original antes de volver a prepararla.</p>}
        <div className="offline-tarjeta"><h2>Registros de esta jornada</h2>
          {trabajo.borradores.length ? <ul className="offline-registros">{trabajo.borradores.map(b => <li key={b.datos.claveIdempotencia}><div><strong>{trabajo.actividades.find(a => a.id === b.actividadId)?.nombre}</strong><small>{b.datos.fecha} · {b.datos.descripcion}</small></div><span>{b.estado === 'SINCRONIZADO' ? 'Sincronizado' : b.estado === 'REVISAR' ? 'Requiere revisión' : b.estado === 'REVISADO' ? 'Revisado manualmente' : 'Pendiente'}</span>{b.estado === 'REVISAR' && <button type="button" className="secondary-button" disabled={ocupado || !enLinea} onClick={() => { void resolverManual(b); }}>Cerrar revisión local</button>}</li>)}</ul> : <p>No hay registros guardados.</p>}
          {trabajo.borradores.some(b => b.estado === 'REVISAR') && <p>Revisá el historial de Proyectos antes de crear otro avance. Los registros no confirmados se conservan localmente.</p>}
        </div>
      </>}
    </>}
  </section>;
}
