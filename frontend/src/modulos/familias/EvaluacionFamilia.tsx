import { fetchConSesion } from '../../infraestructura/autenticacion/clienteSesion';
import {confirmarDescarteFormulario} from '../../shared/componentes/modal-operativo/tecladoModal';
import {useModalTeclado} from '../../shared/componentes/modal-operativo/useModalTeclado';
import Boton from '../../shared/componentes/boton/Boton';
import { useEffect, useState, type FormEvent } from 'react';
import IntegrantesFamilia from './IntegrantesFamilia';
import BrigadaPatrocinadoraFamilia from './BrigadaPatrocinadoraFamilia';
import DocumentosFamilia from './DocumentosFamilia';
import MenuImpresionFamilia from './componentes/impresion-expediente/MenuImpresionFamilia';

const API = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export type DatosGenerales={nombreHistorico?:string|null;codigo:string;comunidad:string;numeroCasa:string|null;direccionReferencia:string|null;activo:boolean};
type Referente={id:string;referenteTipo:string|null;fechaSalida:string|null;telefono:string|null;estadoCivil:string|null;ocupacion:string|null;fechaNacimiento:string|null};
const secciones=[['general','Datos generales'],['integrantes','Integrantes'],['evaluacion','Evaluación socioeconómica y vivienda'],['documentos','Documentos'],['fotografias','Fotografías'],['historial','Historial de apoyos']] as const;
type Seccion=typeof secciones[number][0];
type Proyecto = {
  id: string;
  nombre: string;
  comunidadId: string;
  comunidad: string;
};
export type Perfil = {
  id: string;
  familiaId: string;
  proyectoId: string;
  proyecto: string;
  numeroIntegrantes: number;
  nivelRiesgo: 'BAJO' | 'MEDIO' | 'ALTO' | 'CRITICO';
  numeroHabitaciones: number;
  areaUtilConstruccion: number | null;
  tipoVivienda: string | null;
  ingresoMensual: number | null;
  observaciones: string | null;
  condicionTerreno: string | null;
  tieneElectricidad: boolean | null;
  tieneAgua: boolean | null;
  tienePila: boolean | null;
  tieneFosa: boolean | null;
  estadoCivil: string | null;
  telefonoContacto: string | null;
  fuenteIngresos: string | null;
  estado: 'PENDIENTE' | 'EVALUADO' | 'SELECCIONADO' | 'DESCARTADO' | 'FINALIZADO';
  fechaPerfil: string;
  motivoRevision: string | null;
};
type Formulario = {
  proyectoId: string;
  numeroIntegrantes: number;
  nivelRiesgo: Perfil['nivelRiesgo'];
  numeroHabitaciones: number;
  areaUtilConstruccion: string;
  tipoVivienda: string;
  ingresoMensual: string;
  observaciones: string;
  condicionTerreno: string;
  tieneElectricidad: string;
  tieneAgua: string;
  tienePila: string;
  tieneFosa: string;
  estadoCivil: string;
  telefonoContacto: string;
  fuenteIngresos: string;
};
const inicial: Formulario = {
  proyectoId: '', numeroIntegrantes: 1, nivelRiesgo: 'MEDIO', numeroHabitaciones: 0,
  areaUtilConstruccion: '', tipoVivienda: '', ingresoMensual: '', observaciones: '',
  condicionTerreno: '', tieneElectricidad: '', tieneAgua: '', tienePila: '',
  tieneFosa: '', estadoCivil: '', telefonoContacto: '', fuenteIngresos: '',
};
const estados: Record<Perfil['estado'], string> = {
  PENDIENTE: 'Pendiente de evaluación', EVALUADO: 'Evaluado',
  SELECCIONADO: 'Seleccionado para apoyo', DESCARTADO: 'No seleccionado',
  FINALIZADO: 'Vivienda entregada / expediente finalizado',
};
const siNo = (v: string) => v === '' ? null : v === 'si';
const mostrarSiNo=(v:boolean|null)=>v===null?'Sin determinar':v?'Sí':'No';
const aSiNo = (v: boolean | null) => v === null ? '' : v ? 'si' : 'no';

async function pedir<T>(ruta: string, token: string, opciones: RequestInit = {}): Promise<T> {
  const respuesta = await fetchConSesion(`${API}/familias${ruta}`, {
    ...opciones,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...opciones.headers },
    cache: 'no-store',
  });
  if (!respuesta.ok) {
    const error = await respuesta.json().catch(() => ({})) as { message?: string };
    throw new Error(error.message || 'Error consultando el expediente.');
  }
  return respuesta.json() as Promise<T>;
}

export default function EvaluacionFamilia({
  token, familiaId, comunidadId, nombreFamilia, datosGenerales, puedeGestionar, onCerrar, onActualizacion,
}: {
  token: string;
  familiaId: string;
  comunidadId: string;
  nombreFamilia: string;
  datosGenerales:DatosGenerales;
  puedeGestionar: boolean;
  onCerrar: () => void;
  onActualizacion: () => void;
}) {
  const [seccion,setSeccion]=useState<Seccion>('general');
  const [integrantes,setIntegrantes]=useState<Referente[]>([]);
  const [errorReferente,setErrorReferente]=useState('');
  const [cargandoReferente,setCargandoReferente]=useState(true);
  const referente=integrantes.find(i=>i.referenteTipo&&!i.fechaSalida);
  const [perfiles, setPerfiles] = useState<Perfil[]>([]);
  const [proyectos, setProyectos] = useState<Proyecto[]>([]);
  const [formulario, setFormulario] = useState<Formulario | null>(null);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const modal=useModalTeclado({ocupado:guardando,onCerrar});
  const [recarga, setRecarga] = useState(0);
  const [motivos, setMotivos] = useState<Record<string, string>>({});

  useEffect(() => {
    let vigente = true;
    setError('');
    setCargando(true);
    Promise.all([
      pedir<{ perfiles: Perfil[] }>(`/${familiaId}/perfiles`, token),
      pedir<{ proyectos: Proyecto[] }>('/opciones/proyectos', token),
    ]).then(([datos, opciones]) => {
      if (!vigente) return;
      setPerfiles(datos.perfiles);
      setProyectos(opciones.proyectos.filter((p) => p.comunidadId === comunidadId));
    }).catch((e: Error) => { if (vigente) setError(e.message); })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, [familiaId, comunidadId, token, recarga]);

  useEffect(()=>{
    let vigente=true;setErrorReferente('');setCargandoReferente(true);
    pedir<{integrantes:Referente[]}>(`/${familiaId}/integrantes`,token).then(r=>{if(vigente)setIntegrantes(r.integrantes);}).catch((e:Error)=>{if(vigente)setErrorReferente(e.message);}).finally(()=>{if(vigente)setCargandoReferente(false);});
    return ()=>{vigente=false;};
  },[familiaId,token,recarga]);
  const actualizarIntegrantes=()=>{setRecarga(n=>n+1);onActualizacion();};

  function editar(perfil?: Perfil) {
    setError('');
    setFormulario(perfil ? {
      proyectoId: perfil.proyectoId,
      numeroIntegrantes: perfil.numeroIntegrantes,
      nivelRiesgo: perfil.nivelRiesgo,
      numeroHabitaciones: perfil.numeroHabitaciones,
      areaUtilConstruccion: perfil.areaUtilConstruccion?.toString() ?? '',
      tipoVivienda: perfil.tipoVivienda ?? '',
      ingresoMensual: perfil.ingresoMensual?.toString() ?? '',
      observaciones: perfil.observaciones ?? '',
      condicionTerreno: perfil.condicionTerreno ?? '',
      tieneElectricidad: aSiNo(perfil.tieneElectricidad),
      tieneAgua: aSiNo(perfil.tieneAgua),
      tienePila: aSiNo(perfil.tienePila),
      tieneFosa: aSiNo(perfil.tieneFosa),
      estadoCivil: perfil.estadoCivil ?? '',
      telefonoContacto: perfil.telefonoContacto ?? '',
      fuenteIngresos: perfil.fuenteIngresos ?? '',
    } : { ...inicial, proyectoId: proyectos[0]?.id ?? '',numeroIntegrantes:Math.max(1,integrantes.filter(i=>!i.fechaSalida).length),estadoCivil:referente?.estadoCivil??'',telefonoContacto:referente?.telefono??'' });
  }

  async function guardar(e: FormEvent) {
    e.preventDefault();
    if (!formulario || !formulario.proyectoId || guardando) return;
    setGuardando(true); setError(''); setMensaje('');
    try {
      await pedir(`/${familiaId}/perfiles/${formulario.proyectoId}`, token, {
        method: 'PUT',
        body: JSON.stringify({
          ...formulario,
          areaUtilConstruccion: formulario.areaUtilConstruccion === '' ? null : Number(formulario.areaUtilConstruccion),
          ingresoMensual: formulario.ingresoMensual === '' ? null : Number(formulario.ingresoMensual),
          tieneElectricidad: siNo(formulario.tieneElectricidad),
          tieneAgua: siNo(formulario.tieneAgua),
          tienePila: siNo(formulario.tienePila),
          tieneFosa: siNo(formulario.tieneFosa),
        }),
      });
      setFormulario(null);
      setMensaje('Evaluación guardada como pendiente. Requiere revisión antes de seleccionar a la familia.');
      setRecarga((n) => n + 1);
      onActualizacion();
    } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo guardar.'); }
    finally { setGuardando(false); }
  }

  async function revisar(perfil: Perfil, estado: Perfil['estado']) {
    if (guardando) return;
    setGuardando(true); setError(''); setMensaje('');
    try {
      await pedir(`/${familiaId}/perfiles/${perfil.id}/revisar`, token, {
        method: 'POST', body: JSON.stringify({ estado, motivo: motivos[perfil.id] ?? '' }),
      });
      setMensaje('Estado de evaluación actualizado.');
      setMotivos(actual=>({...actual,[perfil.id]:''}));
      setRecarga((n) => n + 1);
      onActualizacion();
    } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo revisar.'); }
    finally { setGuardando(false); }
  }

  const campo = (nombre: keyof Formulario, valor: string | number) =>
    setFormulario((actual) => actual ? { ...actual, [nombre]: valor } : null);

  function cambiarSeccion(id:Seccion){
    if(id===seccion)return;
    modal.confirmarDescarte(()=>{setFormulario(null);setMotivos({});setSeccion(id);});
  }
  return (
    <div className="familias-modal-fondo" role="presentation"
      onMouseDown={(e) => { if (e.target === e.currentTarget) modal.cerrar(); }}>
      <section ref={modal.ref} tabIndex={-1} className="familias-modal familias-modal--amplio" role="dialog" aria-modal="true"
        aria-labelledby="perfil-familia-titulo">
        <header>
          <div>
            <span className="familias-tarjeta__etiqueta">Expediente familiar · {datosGenerales.codigo}</span>
            <h2 id="perfil-familia-titulo">{nombreFamilia}</h2>
          </div>
          <div className="familias-acciones"><MenuImpresionFamilia token={token} familiaId={familiaId} nombreFamilia={nombreFamilia} datosGenerales={datosGenerales}/><Boton variante="secundario" type="button" data-modal-foco aria-keyshortcuts="Escape" title="Cerrar (Esc)" onClick={modal.cerrar}>Cerrar ×</Boton></div>
        </header>
        <nav className="familias-expediente-nav" aria-label="Secciones del expediente">{secciones.map(([id,titulo])=><Boton key={id} variante={seccion===id?'primario':'secundario'} aria-pressed={seccion===id} onClick={()=>cambiarSeccion(id)}>{titulo}</Boton>)}</nav>
        {seccion==='general'&&<section className="familias-expediente-general"><h3>Datos del hogar</h3><dl>
          <div><dt>Código</dt><dd>{datosGenerales.codigo}</dd></div><div><dt>Comunidad</dt><dd>{datosGenerales.comunidad}</dd></div>
          <div><dt>Casa</dt><dd>{datosGenerales.numeroCasa||'Sin asignar'}</dd></div><div><dt>Dirección</dt><dd>{datosGenerales.direccionReferencia||'Sin registrar'}</dd></div>
          <div><dt>Estado</dt><dd>{datosGenerales.activo?'Activo':'Inactivo'}</dd></div><div><dt>Teléfono del referente</dt><dd>{referente?.telefono||'Sin registrar'}</dd></div>
          <div><dt>Estado civil</dt><dd>{referente?.estadoCivil||'Sin registrar'}</dd></div><div><dt>Ocupación</dt><dd>{referente?.ocupacion||'Sin registrar'}</dd></div>
          <div><dt>Integrantes vigentes registrados</dt><dd>{cargandoReferente?'Consultando…':errorReferente?'No disponible':integrantes.filter(i=>!i.fechaSalida).length}</dd></div>
        </dl>{errorReferente&&<p role="alert" className="familias-error">{errorReferente}</p>}<Boton variante="informativo" onClick={()=>cambiarSeccion('integrantes')}>Consultar o actualizar integrantes</Boton></section>}
        {seccion==='evaluacion'&&<>
        <p className="familias-nota">La evaluación se vincula al proyecto y a la comunidad. No otorga automáticamente una vivienda.</p>
        {error && <p role="alert" className="familias-error">{error}</p>}
        {mensaje && <p role="status" className="familias-aviso">{mensaje}</p>}
        {cargando && <p role="status">Cargando evaluaciones…</p>}
        {!cargando && !perfiles.length && <p>Aún no hay evaluaciones registradas para esta familia.</p>}

        <div className="familias-lista">
          {perfiles.map((p) => (
            <article className="familias-tarjeta" key={p.id}>
              <header><div><h3>{p.proyecto}</h3><small>{p.fechaPerfil}</small></div>
                <span className="familias-estado">{estados[p.estado]}</span></header>
              <dl>
                <div><dt>Integrantes</dt><dd>{p.numeroIntegrantes}</dd></div>
                <div><dt>Ingreso mensual</dt><dd>{p.ingresoMensual === null ? 'Pendiente' : `L ${p.ingresoMensual.toLocaleString('es-HN')}`}</dd></div>
                <div><dt>Riesgo</dt><dd>{p.nivelRiesgo}</dd></div>
              </dl>
              <details className="familias-detalle-evaluacion"><summary>Ver evaluación completa</summary><dl>
                <div><dt>Fuente de ingresos</dt><dd>{p.fuenteIngresos||'Sin registrar'}</dd></div><div><dt>Habitaciones</dt><dd>{p.numeroHabitaciones}</dd></div>
                <div><dt>Área útil (m²)</dt><dd>{p.areaUtilConstruccion??'Sin determinar'}</dd></div><div><dt>Tipo de vivienda</dt><dd>{p.tipoVivienda||'Sin registrar'}</dd></div>
                <div><dt>Condición del terreno</dt><dd>{p.condicionTerreno||'Sin registrar'}</dd></div><div><dt>Electricidad</dt><dd>{mostrarSiNo(p.tieneElectricidad)}</dd></div>
                <div><dt>Agua</dt><dd>{mostrarSiNo(p.tieneAgua)}</dd></div><div><dt>Pila</dt><dd>{mostrarSiNo(p.tienePila)}</dd></div><div><dt>Fosa</dt><dd>{mostrarSiNo(p.tieneFosa)}</dd></div>
                <div><dt>Teléfono registrado en evaluación</dt><dd>{p.telefonoContacto||'Sin registrar'}</dd></div><div><dt>Estado civil registrado</dt><dd>{p.estadoCivil||'Sin registrar'}</dd></div>
              </dl></details>
              {p.observaciones && <p>{p.observaciones}</p>}
              <p className="familias-nota"><strong>Situación de beneficio:</strong> {
                p.estado === 'FINALIZADO' ? 'Familia beneficiada (expediente finalizado)'
                : p.estado === 'SELECCIONADO' ? 'Familia aprobada para el apoyo'
                : p.estado === 'DESCARTADO' ? 'No seleccionada'
                : 'Lista de espera / en evaluación'
              }</p>

              {p.motivoRevision && <p>Motivo de revisión: {p.motivoRevision}</p>}
              {puedeGestionar && <div className="familias-acciones">
                {['PENDIENTE', 'EVALUADO'].includes(p.estado) && (
                  <Boton variante="advertencia" type="button" onClick={() => editar(p)}>Editar evaluación</Boton>)}
                {p.estado === 'PENDIENTE' && (
                  <Boton variante="primario" type="button" disabled={guardando}
                    onClick={() => void revisar(p, 'EVALUADO')}>Marcar evaluado</Boton>)}
                {p.estado === 'EVALUADO' && <p className="familias-nota">
                  Los archivos adjuntos no aprueban automáticamente la vivienda. Usá el proceso de asignación autorizado.
                </p>}
                {['PENDIENTE','EVALUADO'].includes(p.estado) && (
                  <>
                    <input data-modal-cambios={Boolean(motivos[p.id]?.trim())} value={motivos[p.id] ?? ''} maxLength={2000}
                      aria-label={`Motivo de no selección de ${p.proyecto}`}
                      placeholder="Motivo de no selección"
                      onChange={(e) => setMotivos({ ...motivos, [p.id]: e.target.value })}/>
                    <Boton variante="destructivo" type="button" disabled={guardando || !motivos[p.id]?.trim()}
                      onClick={() => void revisar(p, 'DESCARTADO')}>No seleccionar</Boton>
                  </>
                )}
              </div>}
            </article>
          ))}
        </div>

        {puedeGestionar && !formulario && proyectos.length > 0 && (
          <Boton variante="primario" className="familias-boton-principal" type="button" disabled={cargandoReferente||Boolean(errorReferente)} onClick={() => editar()}>
            + Nueva evaluación de vivienda
          </Boton>
        )}

        {formulario && <form className="familias-evaluacion" onSubmit={(e) => void guardar(e)}>
          <h3>Evaluación socioeconómica y habitacional</h3>
          <label>Proyecto de vivienda *
            <select required value={formulario.proyectoId}
              onChange={(e) => campo('proyectoId', e.target.value)}>
              <option value="">Seleccionar proyecto</option>
              {proyectos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
            </select>
          </label>
          <fieldset className="familias-evaluacion-grupo"><legend>Situación socioeconómica</legend><div className="familias-campos-dos">
            <label>Número de integrantes declarados *
              <input type="number" min={1} max={100} required value={formulario.numeroIntegrantes}
                onChange={(e) => campo('numeroIntegrantes', Number(e.target.value))}/>
            </label>
            <label>Nivel de riesgo *
              <select value={formulario.nivelRiesgo}
                onChange={(e) => campo('nivelRiesgo', e.target.value)}>
                <option value="BAJO">Bajo</option><option value="MEDIO">Medio</option>
                <option value="ALTO">Alto</option><option value="CRITICO">Crítico</option>
              </select>
            </label>
            <label>Ingreso mensual estimado (L)
              <input type="number" min={0} step=".01" value={formulario.ingresoMensual}
                onChange={(e) => campo('ingresoMensual', e.target.value)}/>
            </label>
            <label>Fuente de ingresos
              <input maxLength={200} value={formulario.fuenteIngresos}
                onChange={(e) => campo('fuenteIngresos', e.target.value)}/>
            </label>
          </div><p className="familias-nota">Datos de contacto: se toma una copia del referente al crear la evaluación. Para actualizarlos, editá el integrante; las evaluaciones anteriores conservan su información histórica.</p></fieldset>
          <fieldset className="familias-evaluacion-grupo"><legend>Condiciones de vivienda</legend><div className="familias-campos-dos">
            <label>Habitaciones actuales
              <input type="number" min={0} max={50} required value={formulario.numeroHabitaciones}
                onChange={(e) => campo('numeroHabitaciones', Number(e.target.value))}/>
            </label>
            <label>Área útil estimada (m²)
              <input type="number" min={0} step=".01" value={formulario.areaUtilConstruccion}
                onChange={(e) => campo('areaUtilConstruccion', e.target.value)}/>
            </label>
            <label>Tipo de vivienda actual
              <input maxLength={150} value={formulario.tipoVivienda}
                onChange={(e) => campo('tipoVivienda', e.target.value)}/>
            </label>
            <label>Condición del terreno
              <input maxLength={120} value={formulario.condicionTerreno}
                onChange={(e) => campo('condicionTerreno', e.target.value)}/>
            </label>
            {([
              ['tieneElectricidad','Electricidad'],['tieneAgua','Agua'],
              ['tienePila','Pila de almacenamiento'],['tieneFosa','Fosa / saneamiento'],
            ] as const).map(([clave,etiqueta]) => (
              <label key={clave}>{etiqueta}
                <select value={formulario[clave]} onChange={(e) => campo(clave,e.target.value)}>
                  <option value="">Sin determinar</option>
                  <option value="si">Sí</option><option value="no">No</option>
                </select>
              </label>
            ))}
          </div></fieldset>
          <label>Observaciones de campo
            <textarea rows={4} maxLength={3000} value={formulario.observaciones}
              onChange={(e) => campo('observaciones', e.target.value)}/>
          </label>
          <footer>
            <Boton variante="secundario" type="button" disabled={guardando} onClick={e=>confirmarDescarteFormulario(e.currentTarget.closest('form'),()=>setFormulario(null))}>Cancelar</Boton>
            <Boton variante="primario" type="submit" disabled={guardando} className="familias-boton-principal">
              {guardando ? 'Guardando…' : 'Guardar evaluación'}
            </Boton>
          </footer>
        </form>}</>}
        {seccion==='integrantes'&&<IntegrantesFamilia token={token} familiaId={familiaId}
          puedeGestionar={puedeGestionar} onActualizacion={actualizarIntegrantes} />}
        {(seccion==='documentos'||seccion==='fotografias')&&<DocumentosFamilia key={seccion} token={token} familiaId={familiaId}
          puedeGestionar={puedeGestionar} vista={seccion}/>}
        {seccion==='historial'&&<section><h3>Historial de proyectos y apoyos</h3>{cargando&&<p role="status">Consultando historial…</p>}{error&&<p role="alert">{error}</p>}{!cargando&&!perfiles.length&&<p>No hay proyectos asociados al expediente.</p>}
          <div className="familias-lista">{perfiles.map(p=><article className="familias-tarjeta" key={p.id}><h3>{p.proyecto}</h3><p>{p.fechaPerfil} · {estados[p.estado]}</p><BrigadaPatrocinadoraFamilia token={token} familiaId={familiaId} perfilId={p.id} puedeGestionar={puedeGestionar}/></article>)}</div></section>}
      </section>
    </div>
  );
}
