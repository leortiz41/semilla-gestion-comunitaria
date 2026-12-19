import {opcionesVisibles} from '../../tipos/opcionesNavegacion';
import logoSemilla from '../../assets/logo-semilla-app.webp';
import type { ConfiguracionInstitucional } from '../../modulos/configuracion/configuracionInstitucional';
import type { SeccionBarraLateral, SubseccionComunidades } from '../../tipos/navegacion';

interface PropiedadesBarraLateral {
  esDonante: boolean;
  puedeVerReportes?: boolean;
  puedeGestionarDonantes: boolean;
  esSuperadministrador: boolean;
  permisos: string[];
  configuracion: ConfiguracionInstitucional | null;
  seccionActiva?: SeccionBarraLateral;
  subseccionComunidades: SubseccionComunidades;
  alCambiarSeccion: (seccion: SeccionBarraLateral) => void;
  alCambiarSubseccionComunidades: (subseccion: SubseccionComunidades) => void;
}

function BarraLateral({
  esDonante,
  puedeVerReportes,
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
           {opcionesVisibles({esDonante,esSuperadministrador,puedeGestionarDonantes,puedeVerReportes,permisos}).map((opcion) => {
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
