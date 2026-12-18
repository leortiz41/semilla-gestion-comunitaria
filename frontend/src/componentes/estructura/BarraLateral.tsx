import logoSemilla from '../../assets/logo-semilla-app.webp';
import type { ConfiguracionInstitucional } from '../../modulos/configuracion/configuracionInstitucional';
import type { SeccionBarraLateral, SubseccionComunidades } from '../../tipos/navegacion';

interface OpcionNavegacion {
  clave: SeccionBarraLateral;
  etiqueta: string;
}

interface PropiedadesBarraLateral {
  esDonante: boolean;
  puedeVerReportes?: boolean;
  puedeGestionarPlantillas?: boolean;
  puedeGestionarDonantes: boolean;
  esSuperadministrador: boolean;
  permisos: string[];
  configuracion: ConfiguracionInstitucional | null;
  seccionActiva?: SeccionBarraLateral;
  subseccionComunidades: SubseccionComunidades;
  alCambiarSeccion: (seccion: SeccionBarraLateral) => void;
  alCambiarSubseccionComunidades: (subseccion: SubseccionComunidades) => void;
}

const opcionesNavegacion: OpcionNavegacion[] = [
  { clave: 'dashboard', etiqueta: 'Dashboard' },
  { clave: 'comunidades', etiqueta: 'Comunidades' },
  { clave: 'familias', etiqueta: 'Familias' },
  { clave: 'proyectos', etiqueta: 'Proyectos' },
  { clave: 'mapa-impacto', etiqueta: 'Mapa de Impacto' },
  { clave: 'evidencias', etiqueta: 'Evidencias' },
  { clave: 'pagos', etiqueta: 'Pagos' },
  { clave: 'donantes', etiqueta: 'Donantes' },
  { clave: 'usuarios', etiqueta: 'Usuarios' },
  { clave: 'plataforma', etiqueta: 'Superadministración' },
  { clave: 'reportes', etiqueta: 'Reportes' },
  { clave: 'plantillas', etiqueta: 'Plantillas documentales' },
  { clave: 'auditoria', etiqueta: 'Auditoría' },
  { clave: 'configuracion', etiqueta: 'Configuración' },
];

function BarraLateral({
  esDonante,
  puedeVerReportes,
  puedeGestionarPlantillas,
  puedeGestionarDonantes,
  esSuperadministrador,
  permisos,
  configuracion,
  seccionActiva,
  subseccionComunidades,
  alCambiarSeccion,
  alCambiarSubseccionComunidades,
}: PropiedadesBarraLateral) {
  function abrirComunidades(subseccion: SubseccionComunidades) {
    alCambiarSeccion('comunidades');
    alCambiarSubseccionComunidades(subseccion);
  }

  return (
    <div className="barra-lateral">
      <div className="barra-lateral__marca">
        <img
          className="barra-lateral__simbolo"
          draggable={false}
          src={configuracion?.logo||logoSemilla}
          alt="Logo institucional"
        />
        <div>
          <strong>{configuracion?.nombrePublico||'Semilla'}</strong>
          <span>{configuracion?.lema||'Gestión comunitaria'}</span>
        </div>
      </div>

      <nav className="barra-lateral__navegacion" aria-label="Navegación administrativa">
        <p className="barra-lateral__titulo">Módulos</p>
        <ul className="barra-lateral__lista">
           {opcionesNavegacion.filter(({ clave }) =>
            esSuperadministrador ? clave === 'plataforma' : esDonante
              ? (clave === 'proyectos' && permisos.includes('proyectos.ver')) ||
                (clave === 'evidencias' && permisos.includes('evidencias.ver'))
              : clave !== 'plataforma' && (clave !== 'donantes' || puedeGestionarDonantes) && (
                clave === 'dashboard' ||
                (clave === 'reportes' && puedeVerReportes) ||
                (clave === 'plantillas' && puedeGestionarPlantillas) ||
                (clave === 'comunidades' && permisos.includes('comunidades.ver')) ||
                (clave === 'familias' && permisos.includes('familias.ver')) ||
                (['proyectos','mapa-impacto'].includes(clave) && permisos.includes('proyectos.ver')) ||
                (clave === 'evidencias' && (permisos.includes('evidencias.ver') || permisos.includes('evidencias.gestionar'))) ||
                (clave === 'pagos' && permisos.includes('pagos.ver')) ||
                (clave === 'usuarios' && permisos.includes('usuarios.ver')) ||
                (clave === 'configuracion' && permisos.includes('usuarios.gestionar') && permisos.includes('usuarios.ver')) ||
                (clave === 'auditoria' && permisos.includes('auditoria.ver')) ||
                clave === 'donantes'
              )
          ).map((opcion) => {
            const estaActiva = seccionActiva === opcion.clave;
            const esComunidades = opcion.clave === 'comunidades';

            return (
              <li key={opcion.clave} className="barra-lateral__elemento">
                <button
                  className={`barra-lateral__opcion${estaActiva ? ' barra-lateral__opcion--activa' : ''}`}
                  type="button"
                  onClick={() => {
                    alCambiarSeccion(opcion.clave);
                    if (esComunidades) alCambiarSubseccionComunidades('listado');
                  }}
                  aria-current={estaActiva ? 'page' : undefined}
                >
                  {opcion.etiqueta}
                </button>

                {esComunidades && estaActiva && (
                  <div className="barra-lateral__subnavegacion" aria-label="Opciones de comunidades">
                    <button
                      className={`barra-lateral__subopcion${subseccionComunidades === 'listado' ? ' barra-lateral__subopcion--activa' : ''}`}
                      type="button"
                      onClick={() => abrirComunidades('listado')}
                    >
                      Listado
                    </button>
                    <button
                      className={`barra-lateral__subopcion${subseccionComunidades === 'nueva' ? ' barra-lateral__subopcion--activa' : ''}`}
                      type="button"
                      onClick={() => abrirComunidades('nueva')}
                    >
                      Nueva comunidad
                    </button>
                    <button
                      className={`barra-lateral__subopcion${subseccionComunidades === 'zonas' ? ' barra-lateral__subopcion--activa' : ''}`}
                      type="button"
                      onClick={() => abrirComunidades('zonas')}
                    >
                      Zonas
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

export default BarraLateral;
