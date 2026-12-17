import {useId} from 'react';
import {filtrosIniciales, filtrosSolicitud, type FiltrosSolicitudes} from '../hooks/useFlujoPagos';
import type {Solicitud} from '../tipos/pagos.types';
import TarjetaSolicitud from './TarjetaSolicitud';

const campos = [
  ['todos', 'Todos los campos', 'Nombre, proyecto o concepto'],
  ['beneficiario', 'Beneficiario', 'Proveedor o personal contratado'],
  ['proyecto', 'Proyecto', 'Nombre del proyecto'],
  ['solicitante', 'Solicitante', 'Nombre o correo del solicitante'],
  ['concepto', 'Concepto', 'Concepto del pago'],
] as const;

function valores(s: Solicitud, campo: FiltrosSolicitudes['campo']) {
  const datos = {
    beneficiario: [s.proveedor, s.contratado],
    proyecto: [s.proyecto],
    solicitante: [s.solicitanteNombre, s.solicitante],
    concepto: [s.concepto],
  };
  const lista = campo === 'todos' ? Object.values(datos).flat() : datos[campo];
  return lista.filter((v): v is string => !!v?.trim());
}

const normalizar = (texto: string) => texto.trim().replace(/\s+/g, ' ')
  .toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export default function SolicitudesRegistradas({solicitudes, filtros, alFiltrar, cargando}: {
  solicitudes: Solicitud[];
  filtros: FiltrosSolicitudes;
  alFiltrar: (siguiente: FiltrosSolicitudes) => void;
  cargando: boolean;
}) {
  const listaId = useId();
  const {estado, campo, texto} = filtros;
  const termino = normalizar(texto);
  const coincideEstado = (s: Solicitud) => estado === 'TODAS' || s.estado === estado;
  const coincidencias = termino
    ? solicitudes.filter(s => valores(s, campo).some(v => normalizar(v).includes(termino)))
    : solicitudes;
  const visibles = coincidencias.filter(coincideEstado);
  const sugerencias = campo === 'todos' ? [] :
    [...new Set(solicitudes.filter(coincideEstado).flatMap(s => valores(s, campo)))]
      .sort((a, b) => a.localeCompare(b, 'es'));

  return <section className="pagos-solicitudes" aria-label="Solicitudes registradas">
    <header>
      <h3>Solicitudes registradas</h3>
      <span className="pagos-nota" role="status">{cargando ? 'Actualizando…' :
        `${visibles.length} de ${solicitudes.length} solicitudes`}</span>
    </header>
    <div className="pagos-historial__filtros" role="search" aria-label="Filtrar solicitudes de pago">
      <label>Estado
        <select value={estado} onChange={e => alFiltrar({...filtros, estado: e.target.value as FiltrosSolicitudes['estado']})}>
          {filtrosSolicitud.map(([clave, nombre]) => {
            const cantidad = clave === 'TODAS' ? coincidencias.length : coincidencias.filter(s => s.estado === clave).length;
            return <option key={clave} value={clave}>{nombre} ({cantidad})</option>;
          })}
        </select>
      </label>
      <label>Buscar por
        <select value={campo} onChange={e => alFiltrar({...filtros, campo: e.target.value as FiltrosSolicitudes['campo']})}>
          {campos.map(([clave, nombre]) => <option key={clave} value={clave}>{nombre}</option>)}
        </select>
      </label>
      <label>Buscar
        <input type="search" value={texto} autoComplete="off" list={sugerencias.length ? listaId : undefined}
          placeholder={campos.find(([clave]) => clave === campo)?.[2]}
          onChange={e => alFiltrar({...filtros, texto: e.target.value})}/>
      </label>
      {sugerencias.length > 0 && <datalist id={listaId}>
        {sugerencias.map(valor => <option key={valor} value={valor}/>)}
      </datalist>}
      <button type="button" onClick={() => alFiltrar(filtrosIniciales)}>Limpiar filtros</button>
    </div>
    {solicitudes.length === 250 && <small className="pagos-nota">Los filtros se aplican a las 250 solicitudes más recientes.</small>}
    {visibles.length > 0
      ? <div className="pagos-listado">{visibles.map(s => <TarjetaSolicitud key={s.id} solicitud={s}/>)}</div>
      : !cargando && <p className="pagos-nota">{solicitudes.length
        ? 'No hay solicitudes que coincidan con los filtros.' : 'Todavía no hay solicitudes registradas.'}</p>}
  </section>;
}
