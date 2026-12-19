import type {ReactNode} from 'react';
import CampanaNotificaciones from './CampanaNotificaciones';
import type { DestinoProyecto } from '../../lib/api';
import '../../estilos/estructura/encabezadoAdministrativo.css';

interface PropiedadesEncabezadoAdministrativo {
  correoUsuario: string;
  buscador?:ReactNode;
  token?: string|null;
  identidad?: string;
  alAbrirPagos?: (solicitudId: string) => void;
  alAbrirProyectos?: (destino: DestinoProyecto) => void;
  procesando?: boolean;
  alAbrirNotificaciones?: () => void;
  alAbrirPerfil?: () => void;
  alCerrarSesion: () => void;
}

function EncabezadoAdministrativo({
  correoUsuario,buscador,token,identidad,alAbrirPagos,alAbrirProyectos,
  procesando = false,
  alAbrirPerfil,alAbrirNotificaciones,
  alCerrarSesion,
}: PropiedadesEncabezadoAdministrativo) {
  return (
    <div className="encabezado-administrativo">
      <div>
        <p className="encabezado-administrativo__etiqueta">Área administrativa</p>
        <strong className="encabezado-administrativo__titulo">Semilla</strong>
      </div>

      <div className="encabezado-administrativo__acciones">
        {buscador}
        <a className="encabezado-administrativo__ayuda" href="/ayuda/index.html" target="_blank" rel="noopener noreferrer" title="Centro de ayuda de SEMILLA (abre en otra pestaña)">Ayuda</a>
        {token&&<CampanaNotificaciones key={identidad} token={token} alAbrirPagos={alAbrirPagos} alAbrirProyectos={alAbrirProyectos} alAbrirCentro={alAbrirNotificaciones}/>}
        <button
          className="encabezado-administrativo__usuario"
          type="button"
          onClick={alAbrirPerfil}
          disabled={!alAbrirPerfil}
          title="Abrir perfil y seguridad"
        >
          {correoUsuario}
        </button>
        <button
          className="encabezado-administrativo__cerrar-sesion"
          type="button"
          onClick={alCerrarSesion}
          disabled={procesando}
        >
          Cerrar sesión
        </button>
      </div>
    </div>
  );
}

export default EncabezadoAdministrativo;
