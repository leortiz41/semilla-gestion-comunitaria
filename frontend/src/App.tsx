import {IdentidadDocumentalProvider} from './contextos/IdentidadDocumental';
import NotificacionesProvider from './contextos/NotificacionesProvider';
import { FormEvent, lazy, Suspense, useEffect, useState } from 'react';
import logoSemilla from './assets/logo-semilla-app.webp';
import BarraLateral from './componentes/estructura/BarraLateral';
import EncabezadoAdministrativo from './componentes/estructura/EncabezadoAdministrativo';
import EstructuraAdministrativa from './componentes/estructura/EstructuraAdministrativa';
import { cargarConfiguracion,contraste,type ConfiguracionInstitucional } from './modulos/configuracion/configuracionInstitucional';
import type { SeccionAdministrativa, SubseccionComunidades } from './tipos/navegacion';
import {
  cambiarContrasena,
  cerrarSesion,
  iniciarSesion,
  renovarSesion,
  obtenerEstadoInicializacionSuperadministrador,
  type DestinoProyecto,
  type UsuarioSesion,
} from './lib/api';

const CentroPersonalNotificaciones = lazy(() => import('./modulos/notificaciones/CentroPersonalNotificaciones'));
const PaginaReportes = lazy(() => import('./modulos/reportes/PaginaReportes'));
const PaginaDonantes = lazy(() => import('./modulos/donantes/PaginaDonantes'));
const SeguimientoDonante = lazy(() => import('./modulos/proyectos/SeguimientoDonante'));
const PaginaAuditoria = lazy(() => import('./modulos/auditoria/PaginaAuditoria'));
const EditorPlantillas = lazy(() => import('./modulos/configuracion/EditorPlantillas'));
const PaginaConfiguracion = lazy(() => import('./modulos/configuracion/PaginaConfiguracion'));
const PaginaComunidades = lazy(() => import('./modulos/comunidades/PaginaComunidades'));
const PaginaDashboard = lazy(() => import('./modulos/dashboard/PaginaDashboard'));
const PaginaEvidencias = lazy(() => import('./modulos/evidencias/PaginaEvidencias'));
const PaginaMapaImpacto = lazy(() => import('./modulos/mapa-impacto/PaginaMapaImpacto'));
const PaginaFamilias = lazy(() => import('./modulos/familias/PaginaFamilias'));
const PaginaPagos = lazy(() => import('./modulos/pagos/PaginaPagos'));
const PaginaPerfilSeguridad = lazy(() => import('./modulos/perfil/PaginaPerfilSeguridad'));
const PaginaProyectos = lazy(() => import('./modulos/proyectos/PaginaProyectos'));
const PaginaUsuarios = lazy(() => import('./modulos/usuarios/PaginaUsuarios'));
const PaginaPlataforma = lazy(() => import('./modulos/usuarios/PaginaPlataforma'));
const AsistenteSuperadministradorInicial = lazy(() => import('./modulos/autenticacion/AsistenteSuperadministradorInicial'));

function CargandoModulo() {
  return <div className="notice" role="status" aria-live="polite">Cargando módulo de Semilla…</div>;
}

const pillars = [
  {
    title: 'Comunidades',
    description: 'Organiza zonas, comunidades, familias y beneficiarios desde un solo lugar.',
  },
  {
    title: 'Recursos',
    description: 'Da seguimiento a donaciones, materiales, presupuestos y su utilización.',
  },
  {
    title: 'Proyectos',
    description: 'Relaciona programas, actividades, evidencias y resultados comunitarios.',
  },
];

type Vista = 'inicio' | 'login' | 'inicializacion' | 'sesion';
const RUTA_SUPERADMINISTRACION = '/superadministracion';

function esRutaSuperadministracion(): boolean {
  return window.location.pathname.replace(/\/+$/, '') === RUTA_SUPERADMINISTRACION;
}

function mostrarRutaSuperadministracion(): void {
  if (!esRutaSuperadministracion()) {
    window.history.replaceState({}, '', RUTA_SUPERADMINISTRACION);
  }
}

function mostrarRutaBienvenida(): void {
  window.history.replaceState({}, '', '/inicio');
}

function mostrarRutaLogin(): void {
  if (!esRutaSuperadministracion()) window.history.replaceState({}, '', '/login');
}

function mostrarRutaInicio(): void {
  if (window.location.pathname !== '/') {
    window.history.replaceState({}, '', '/');
  }
}

const SECCIONES_CON_RUTA = ['comunidades', 'familias', 'proyectos', 'pagos', 'donantes', 'usuarios', 'auditoria', 'plantillas'] as const;
function seccionDeRuta(): SeccionAdministrativa {
  const segmento = window.location.pathname.replace(/^\/+|\/+$/g, '');
  return SECCIONES_CON_RUTA.find(seccion => seccion === segmento) ?? 'dashboard';
}
function rutaPermitida(usuario: UsuarioSesion): SeccionAdministrativa {
  if (usuario.roles.includes('SUPERADMINISTRADOR')) return 'plataforma';
  if (usuario.roles.some(rol => rol === 'DONANTE' || rol === 'CONSULTA')) return 'proyectos';
  const seccion = seccionDeRuta();
  const permisos = usuario.permisos;
  switch (seccion) {
    case 'comunidades': return permisos.includes('comunidades.ver') ? seccion : 'dashboard';
    case 'familias': return usuario.roles.some(rol => ['ADMINISTRADOR','COORDINADOR','CAMPO'].includes(rol)) && permisos.includes('comunidades.ver') ? seccion : 'dashboard';
    case 'proyectos': return permisos.includes('proyectos.ver') ? seccion : 'dashboard';
    case 'pagos': return permisos.includes('pagos.ver') ? seccion : 'dashboard';
    case 'donantes': return usuario.roles.includes('ADMINISTRADOR') && ['usuarios.gestionar','proyectos.gestionar','evidencias.gestionar'].every(p => permisos.includes(p)) ? seccion : 'dashboard';
    case 'usuarios': return permisos.includes('usuarios.ver') ? seccion : 'dashboard';
    case 'auditoria': return usuario.roles.some(rol => ['ADMINISTRADOR','COORDINADOR'].includes(rol)) && permisos.includes('auditoria.ver') ? seccion : 'dashboard';
    default: return 'dashboard';
  }
}

function App() {
  const [vista, setVista] = useState<Vista>(() => window.location.pathname.replace(/\/+$/, '') === '/inicio' ? 'inicio' : 'login');
  const [{seccion: seccionAdministrativa, destinoProyecto, solicitudId, apertura}, navegar] = useState<{
    seccion: SeccionAdministrativa;
    destinoProyecto?: DestinoProyecto;
    solicitudId?: string;
    apertura: number;
  }>({seccion: 'dashboard', apertura: 0});
  function setSeccionAdministrativa(seccion: SeccionAdministrativa) {
    navegar({seccion, apertura: 0});
  }
  function abrirSolicitudDesdeAviso(solicitudId: string) {
    navegar(actual => ({seccion: 'pagos', solicitudId, apertura: actual.apertura + 1}));
    window.scrollTo({top: 0, behavior: 'auto'});
  }
  function abrirProyectoDesdeAviso(destinoProyecto: DestinoProyecto) {
    // Cada clic debe abrir el destino, incluso si ya estamos en el mismo proyecto.
    navegar(actual => ({seccion: 'proyectos', destinoProyecto, apertura: actual.apertura + 1}));
    window.scrollTo({top: 0, behavior: 'auto'});
  }
  const [subseccionComunidades, setSubseccionComunidades] = useState<SubseccionComunidades>('listado');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [usuario, setUsuario] = useState<UsuarioSesion | null>(null);
  const [configuracion, setConfiguracion] = useState<ConfiguracionInstitucional | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [procesando, setProcesando] = useState(false);
  const [mostrarCambioClave, setMostrarCambioClave] = useState(false);
  const [contrasenaActual, setContrasenaActual] = useState('');
  const [contrasenaNueva, setContrasenaNueva] = useState('');
  const [confirmacionContrasena, setConfirmacionContrasena] = useState('');
  const [inicializacionDisponible, setInicializacionDisponible] = useState<boolean | null>(null);

  useEffect(() => {
    let activo = true;

    renovarSesion()
      .then((sesion) => {
        if (!activo) return;
        setAccessToken(sesion.accessToken);
        setUsuario(sesion.usuario);
        setVista('sesion');
        const esSuperadministrador = sesion.usuario.roles.includes('SUPERADMINISTRADOR');
        setSeccionAdministrativa(rutaPermitida(sesion.usuario));
        if (esSuperadministrador) mostrarRutaSuperadministracion();
        else if (esRutaSuperadministracion()) mostrarRutaInicio();
        setSubseccionComunidades('listado');
        setMostrarCambioClave(sesion.usuario.debeCambiarContrasena);
      })
      .catch(() => {
        // No tener cookie activa al abrir la app es un estado normal.
      });

    return () => {
      activo = false;
    };
  }, []);

  useEffect(() => {
    if (!accessToken || !usuario || usuario.roles.includes('SUPERADMINISTRADOR')) {
      setConfiguracion(null);
      return;
    }
    let vigente=true;
    setConfiguracion(null);
    cargarConfiguracion(accessToken).then(datos=>{if(vigente)setConfiguracion(datos);})
      .catch(()=>{if(vigente)setConfiguracion(null);});
    return ()=>{vigente=false;};
  },[accessToken,usuario?.id]);

  useEffect(() => {
    if (!configuracion || vista!=='sesion') return;
    const papel={A4:'A4',LETTER:'letter',LEGAL:'legal'}[configuracion.pdfPapel];
    const orientacion=configuracion.pdfOrientacion;
    const margen=configuracion.pdfMargenMm;
    const estilos=document.createElement('style');
    estilos.textContent='@page { size: '+papel+' '+orientacion+'; margin: '+margen+'mm; }';
    document.head.appendChild(estilos);
    return ()=>{estilos.remove();};
  },[configuracion?.pdfPapel,configuracion?.pdfOrientacion,configuracion?.pdfMargenMm,vista]);

  useEffect(() => {
    if (vista !== 'login') return;
    let activo = true;
    obtenerEstadoInicializacionSuperadministrador().then(
      ({ disponible }) => { if (activo) setInicializacionDisponible(disponible); },
      () => { if (activo) setInicializacionDisponible(false); },
    );
    return () => { activo = false; };
  }, [vista]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProcesando(true);
    setError(null);
    setMensaje(null);

    try {
      const sesion = await iniciarSesion(email.trim(), password);
      setAccessToken(sesion.accessToken);
      setUsuario(sesion.usuario);
      setVista('sesion');
      const esSuperadministrador = sesion.usuario.roles.includes('SUPERADMINISTRADOR');
      setSeccionAdministrativa(rutaPermitida(sesion.usuario));
      if (esSuperadministrador) mostrarRutaSuperadministracion();
      else if (esRutaSuperadministracion()) mostrarRutaInicio();
      setSubseccionComunidades('listado');
      setPassword('');
      setMostrarCambioClave(sesion.usuario.debeCambiarContrasena);
      setMensaje('Sesión iniciada correctamente.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No fue posible iniciar sesión.');
    } finally {
      setProcesando(false);
    }
  }

  async function handleRefresh() {
    setProcesando(true);
    setError(null);
    setMensaje(null);

    try {
      const sesion = await renovarSesion();
      setAccessToken(sesion.accessToken);
      setUsuario(sesion.usuario);
      setMensaje('La sesión se renovó correctamente.');
    } catch (err) {
      setAccessToken(null);
      setUsuario(null);
      setVista('login');
      setError(err instanceof Error ? err.message : 'No fue posible renovar la sesión.');
    } finally {
      setProcesando(false);
    }
  }

  async function handleLogout() {
    setProcesando(true);
    setError(null);
    setMensaje(null);

    try {
      await cerrarSesion();
    } finally {
      setAccessToken(null);
      setUsuario(null);
      setEmail('');
      setPassword('');
      setMostrarCambioClave(false);
      setInicializacionDisponible(null);
      setSeccionAdministrativa('dashboard');
      setSubseccionComunidades('listado');
      setVista('login');
      mostrarRutaInicio();
      setProcesando(false);
    }
  }

  function handleInicializacionCompletado(correo: string) {
    setEmail(correo);
    setPassword('');
    setInicializacionDisponible(false);
    setVista('login');
    setMensaje('La cuenta SUPERADMINISTRADOR fue creada. Inicia sesión para continuar.');
    setError(null);
  }

  async function handleCambioContrasena(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMensaje(null);

    if (!accessToken) {
      setError('La sesión no está disponible. Inicia sesión nuevamente.');
      return;
    }

    if (contrasenaNueva !== confirmacionContrasena) {
      setError('La confirmación de la nueva contraseña no coincide.');
      return;
    }

    setProcesando(true);

    try {
      await cambiarContrasena(accessToken, contrasenaActual, contrasenaNueva);
      setAccessToken(null);
      setUsuario(null);
      setContrasenaActual('');
      setContrasenaNueva('');
      setConfirmacionContrasena('');
      setMostrarCambioClave(false);
      setSeccionAdministrativa('dashboard');
      setSubseccionComunidades('listado');
      setVista('login');
      setMensaje('Contraseña actualizada. Inicia sesión nuevamente con tu nueva contraseña.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No fue posible cambiar la contraseña.');
    } finally {
      setProcesando(false);
    }
  }

  const esSuperadministrador = usuario?.roles.includes('SUPERADMINISTRADOR') ?? false;
  const esDonante = usuario?.roles.some((rol) => rol === 'DONANTE' || rol === 'CONSULTA') ?? false;
  const puedeGestionarDonantes = usuario?.roles.includes('ADMINISTRADOR') &&
    ['usuarios.gestionar', 'proyectos.gestionar', 'evidencias.gestionar']
      .every((permiso) => usuario.permisos.includes(permiso));
  const seccionVisible = esSuperadministrador && seccionAdministrativa !== 'perfil' ? 'plataforma' :
    esDonante && !['proyectos', 'evidencias', 'perfil'].includes(seccionAdministrativa)
    ? 'proyectos'
    : seccionAdministrativa;

  // Sin sesión la URL conserva el destino solicitado; nunca renderiza datos privados.
  useEffect(() => {
    if (vista !== 'sesion' || !usuario) return;
    if (esSuperadministrador) { mostrarRutaSuperadministracion(); return; }
    const destino = SECCIONES_CON_RUTA.some(seccion => seccion === seccionVisible) ? '/' + seccionVisible : '/';
    if (window.location.pathname !== destino) window.history.replaceState({}, '', destino);
  }, [vista, usuario, seccionVisible, esSuperadministrador]);

  function renderizarSeccionAdministrativa() {
    switch (seccionVisible) {
      case 'comunidades':
        if (!accessToken) return null;

        return (
          <PaginaComunidades
            subseccion={subseccionComunidades}
            tokenAcceso={accessToken}
            alCambiarSubseccion={setSubseccionComunidades}
          />
        );
      case 'familias':
        return !esDonante && usuario && accessToken && usuario.permisos.includes('comunidades.ver')
          ? <PaginaFamilias token={accessToken}
              puedeGestionar={usuario.roles.some((rol) => rol === 'ADMINISTRADOR' || rol === 'COORDINADOR') &&
                usuario.permisos.includes('comunidades.gestionar')} /> : null;
      case 'proyectos':
        return esDonante && accessToken
          ? <SeguimientoDonante tokenAcceso={accessToken} vista="proyectos" />
          : usuario && accessToken ? (
            <PaginaProyectos
              key={apertura}
              destinoInicial={destinoProyecto}
              token={accessToken}
              usuarioEmail={usuario.email}
              puedeVer={usuario.permisos.includes('proyectos.ver')}
              puedeGestionar={usuario.permisos.includes('proyectos.gestionar')}
              puedeRegistrarAvance={usuario.permisos.includes('actividades.avance.gestionar')}
              puedeRevisarAvance={usuario.permisos.includes('actividades.avance.revisar')}
              puedeCorregirAvance={usuario.permisos.includes('actividades.avance.corregir')}
            />
          ) : null;
      case 'mapa-impacto':
        return !esDonante && accessToken && usuario?.permisos.includes('proyectos.ver')
          ? <PaginaMapaImpacto token={accessToken} usuarioId={usuario.id} /> : null;
      case 'evidencias':
        return esDonante && accessToken
          ? <SeguimientoDonante tokenAcceso={accessToken} vista="evidencias" usuarioId={usuario?.id} />
          : usuario && accessToken ? (
              <PaginaEvidencias token={accessToken} usuarioEmail={usuario.email}
                puedeGestionar={usuario.permisos.includes('evidencias.gestionar')} />
            ) : null;
      case 'pagos':
        return !esDonante && usuario && accessToken && usuario.permisos.includes('pagos.ver')
          ? <PaginaPagos key={apertura} token={accessToken} solicitudInicialId={solicitudId}
              puedeSolicitar={usuario.roles.some(r=>r==='ADMINISTRADOR'||r==='COORDINADOR'||r==='CAMPO')}
              puedeGestionar={usuario.permisos.includes('pagos.gestionar') && usuario.roles.some(r=>r==='ADMINISTRADOR'||r==='COORDINADOR')} /> : null;
      case 'donantes':
        return puedeGestionarDonantes && accessToken ? <PaginaDonantes token={accessToken} /> : null;
      case 'plataforma':
        return esSuperadministrador && accessToken ? <PaginaPlataforma token={accessToken} /> : null;
      case 'usuarios':
        return usuario && accessToken ? (
          <PaginaUsuarios
            tokenAcceso={accessToken}
            puedeVer={usuario.permisos.includes('usuarios.ver')}
            puedeGestionarAcceso={Boolean(puedeGestionarDonantes)}
            puedeGestionarCuentas={Boolean(usuario.roles.includes('ADMINISTRADOR') && usuario.permisos.includes('usuarios.gestionar'))}

          />
        ) : null;
      case 'auditoria':
        return usuario&&accessToken&&usuario.permisos.includes('auditoria.ver')
          ? <PaginaAuditoria token={accessToken}/> : null;
      case 'plantillas':
        return !esDonante&&!esSuperadministrador&&usuario&&accessToken&&usuario.roles.includes('ADMINISTRADOR')&&usuario.permisos.includes('usuarios.gestionar')
          ? configuracion ? <EditorPlantillas key={accessToken} token={accessToken} identidad={configuracion}/> : <p role="status">Cargando identidad institucional…</p> : null;
      case 'configuracion':
        return usuario&&accessToken&&usuario.roles.includes('ADMINISTRADOR')&&usuario.permisos.includes('usuarios.gestionar')
          ? <PaginaConfiguracion token={accessToken} onActualizar={setConfiguracion}/> : null;
      case 'reportes':
        return !esDonante&&!esSuperadministrador&&usuario&&accessToken&&usuario.roles.some(r=>r==='ADMINISTRADOR'||r==='COORDINADOR') ? <PaginaReportes token={accessToken} usuario={usuario} nombreInstitucional={configuracion?.nombrePublico||usuario.organizacion.nombre} logo={configuracion?.logo}/> : null;
      case 'notificaciones':
        return !esDonante&&!esSuperadministrador&&accessToken ? <CentroPersonalNotificaciones token={accessToken} alVolver={()=>setSeccionAdministrativa('perfil')} alAbrirPagos={usuario?.permisos.includes('pagos.ver')?abrirSolicitudDesdeAviso:undefined} alAbrirProyectos={usuario?.permisos.includes('proyectos.ver')?abrirProyectoDesdeAviso:undefined}/> : null;
      case 'perfil':
        if (!usuario) return null;

        return (
          <PaginaPerfilSeguridad
            token={accessToken||''}
            usuario={usuario}
            mensaje={mensaje}
            error={error}
            procesando={procesando}
            mostrarCambioClave={mostrarCambioClave}
            contrasenaActual={contrasenaActual}
            contrasenaNueva={contrasenaNueva}
            confirmacionContrasena={confirmacionContrasena}
            alAbrirNotificaciones={!esDonante&&!esSuperadministrador?()=>setSeccionAdministrativa('notificaciones'):undefined}
            alVolverDashboard={() => setSeccionAdministrativa('dashboard')}
            alRenovarSesion={handleRefresh}
            alAlternarCambioClave={() => setMostrarCambioClave((actual) => !actual)}
            alCambiarContrasena={handleCambioContrasena}
            alCambiarContrasenaActual={setContrasenaActual}
            alCambiarContrasenaNueva={setContrasenaNueva}
            alCambiarConfirmacionContrasena={setConfirmacionContrasena}
          />
        );
      case 'dashboard':
      default:
        return <PaginaDashboard tokenAcceso={accessToken} usuarioEmail={usuario?.email ?? 'sesion'} puedeVerNotificaciones={!!usuario?.roles.includes('ADMINISTRADOR')&&!!usuario?.permisos.includes('auditoria.ver')} />;
    }
  }

  return (
    <main className={`page-shell${vista === 'inicio' ? ' page-shell--inicio' : ''}`}
      style={configuracion&&vista==='sesion'?{
        '--institucion-primario':configuracion.colorPrimario,
        '--institucion-secundario':configuracion.colorSecundario,
        '--institucion-fondo':configuracion.colorFondo,
        '--institucion-texto-primario':contraste(configuracion.colorPrimario),
        '--institucion-texto-secundario':contraste(configuracion.colorSecundario),
      } as React.CSSProperties:undefined}>
      {vista !== 'sesion' && (
        <header className="topbar">
          <div className="brand-inline">
            <img className="brand-dot" src={logoSemilla} alt="Logo de Semilla" />
            <div>
              <strong>Semilla</strong>
              <span>Gestión comunitaria</span>
            </div>
          </div>
        </header>
      )}

      {vista === 'inicio' && (
        <>
          <section className="hero">
            <img className="brand-mark" src={logoSemilla} alt="Logo de Semilla" />
            <p className="eyebrow">Gestión comunitaria</p>
            <h1>Semilla</h1>
            <p className="tagline">Recursos que generan desarrollo</p>
            <p className="hero-copy">
              Una plataforma para conectar recursos, programas y personas con el impacto que generan
              en las comunidades.
            </p>
            <div className="actions">
              <button className="primary-button" type="button" onClick={() => { setVista('login'); mostrarRutaLogin(); }}>
                Iniciar sesión
              </button>
              <span className="version-badge">Entorno de validación · Autenticación</span>
            </div>
          </section>

          <section className="pillars" aria-label="Áreas principales">
            {pillars.map((pillar) => (
              <article className="pillar-card" key={pillar.title}>
                <h2>{pillar.title}</h2>
                <p>{pillar.description}</p>
              </article>
            ))}
          </section>
        </>
      )}

      {vista === 'login' && (
        <section className="auth-layout">
          <div className="auth-copy">
            <p className="eyebrow">Acceso seguro</p>
            <h1 className="auth-title">Bienvenido a Semilla</h1>
            <p>
              Inicia sesión para validar tu identidad, rol y permisos contra el backend y Neon PostgreSQL.
            </p>
            <button className="text-button" type="button" onClick={() => { setVista('inicio'); mostrarRutaBienvenida(); }}>
              ← Volver al inicio
            </button>
          </div>

          <form className="auth-card" method="post" onSubmit={handleLogin}>
            <div>
              <p className="eyebrow">Cuenta</p>
              <h2>Iniciar sesión</h2>
            </div>

            {mensaje && <div className="notice success">{mensaje}</div>}
            {error && <div className="notice error">{error}</div>}

            <label>
              Correo electrónico
              <input
                type="email"
                name="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="usuario@organizacion.org"
                autoComplete="username"
                required
              />
            </label>

            <label>
              Contraseña
              <input
                type="password"
                name="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Tu contraseña"
                autoComplete="current-password"
                required
              />
            </label>

            <button className="primary-button full" type="submit" disabled={procesando}>
              {procesando ? 'Validando…' : 'Entrar'}
            </button>

            <button className="text-button inicializacion-link" type="button" onClick={() => {
              setError(null); setMensaje(null); setVista('inicializacion');
            }}>
              Configurar la cuenta inicial de plataforma
            </button>
            {inicializacionDisponible === false && (
              <p className="form-help inicializacion-ayuda" role="status">
                El asistente todavía requiere configuración del entorno de desarrollo.
              </p>
            )}

            <p className="form-help">
              La sesión utiliza un JWT de acceso y un refresh token protegido mediante cookie HttpOnly.
            </p>
          </form>
        </section>
      )}

      {vista === 'inicializacion' && (
        <Suspense fallback={<CargandoModulo />}>
        <AsistenteSuperadministradorInicial
          alVolver={() => { setError(null); setVista('login'); }}
          alCompletar={handleInicializacionCompletado}
        />
        </Suspense>
      )}

      {vista === 'sesion' && usuario && (
        <NotificacionesProvider key={usuario.organizacion.id+':'+usuario.id} token={esSuperadministrador?null:accessToken}>
        <IdentidadDocumentalProvider value={{institucion:configuracion?.nombrePublico||usuario.organizacion.nombre,logo:configuracion?.pdfMostrarLogo===false?null:configuracion?.logo,lema:configuracion?.pdfMostrarLema?configuracion.lema:undefined,emisor:usuario.nombre||usuario.email,papel:configuracion?.pdfPapel,orientacion:configuracion?.pdfOrientacion,margenMm:configuracion?.pdfMargenMm}}>
        <EstructuraAdministrativa
          menuMovilPlegable
          barraLateral={(
            <BarraLateral
              seccionActiva={seccionVisible === 'perfil' || seccionVisible === 'notificaciones' ? undefined : seccionVisible}
              esDonante={esDonante}
              puedeGestionarPlantillas={usuario.roles.includes('ADMINISTRADOR')&&usuario.permisos.includes('usuarios.gestionar')}
              puedeVerReportes={usuario.roles.some(r=>r==='ADMINISTRADOR'||r==='COORDINADOR')}
              esSuperadministrador={esSuperadministrador}
              permisos={usuario.permisos}
              configuracion={configuracion}
              puedeGestionarDonantes={Boolean(puedeGestionarDonantes)}
              subseccionComunidades={subseccionComunidades}
              alCambiarSeccion={setSeccionAdministrativa}
              alCambiarSubseccionComunidades={setSubseccionComunidades}
            />
          )}
          encabezado={(
            <EncabezadoAdministrativo
              correoUsuario={usuario.email}
              token={esSuperadministrador?null:accessToken}
              identidad={usuario.organizacion.id+':'+usuario.id}
              alAbrirPagos={!esDonante&&!esSuperadministrador&&usuario.permisos.includes('pagos.ver')?abrirSolicitudDesdeAviso:undefined}
              alAbrirProyectos={!esDonante&&!esSuperadministrador&&usuario.permisos.includes('proyectos.ver')?abrirProyectoDesdeAviso:undefined}
              procesando={procesando}
              alAbrirNotificaciones={!esDonante&&!esSuperadministrador?()=>setSeccionAdministrativa('notificaciones'):undefined}
              alAbrirPerfil={() => setSeccionAdministrativa('perfil')}
              alCerrarSesion={handleLogout}
            />
          )}
          contenido={(
            <>
              {usuario.debeCambiarContrasena && (
                <div className="notice warning" role="alert">
                  <strong>Estás utilizando una contraseña temporal.</strong>
                  <p>Por seguridad, cambiá tu contraseña desde Mi perfil → Seguridad para proteger tu cuenta.</p>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => {
                      setSeccionAdministrativa('perfil');
                      setMostrarCambioClave(true);
                    }}
                  >
                    Cambiar mi contraseña
                  </button>
                </div>
              )}
              {seccionVisible==='dashboard'&&configuracion&&!esSuperadministrador&&(
                <div className="bienvenida-institucional">
                  <div>
                    <span>{configuracion.nombrePublico}</span>
                    <h2>{configuracion.bienvenidaTitulo}</h2>
                    <p>{configuracion.bienvenidaTexto}</p>
                    <small>{configuracion.lema}</small>
                  </div>
                  {configuracion.logo&&<img src={configuracion.logo} alt="Logotipo de la organización"/>}
                </div>
              )}
              <Suspense fallback={<CargandoModulo />}>
                {renderizarSeccionAdministrativa()}
              </Suspense>
            </>
          )}
        />
        </IdentidadDocumentalProvider>
        </NotificacionesProvider>
      )}

      <footer>
        <div className="footer__identidad">
          <span>{vista==='sesion'&&configuracion?configuracion.nombrePublico:'Semilla'} · Plataforma de Gestión Comunitaria</span>
          <span>{vista==='sesion'&&configuracion?configuracion.lema:'Las transformaciones comunitarias surgen con la gestión adecuada de los recursos'}</span>
        </div>
        <div className="footer__creditos">
          <span>© 2026 Semilla · Todos los derechos reservados</span>
          <span>Milton Ortiz · Fase I</span>
          <a href="/privacidad.html" target="_blank" rel="noopener noreferrer">Política de privacidad</a>
        </div>
      </footer>
    </main>
  );
}

export default App;
