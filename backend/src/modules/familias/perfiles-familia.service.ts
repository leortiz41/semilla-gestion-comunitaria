import type { CasosUsoPerfilesFamilia } from './familias.ports.js';

// La composición inyecta la persistencia; el servicio no conoce PostgreSQL.
export function crearServicioPerfilesFamilia(
  repositorio: CasosUsoPerfilesFamilia,
): CasosUsoPerfilesFamilia {
  return {
    consultarProyectosDePerfiles: (parametros) =>
      repositorio.consultarProyectosDePerfiles(parametros),
    consultarPerfilesFamiliares: (parametros) =>
      repositorio.consultarPerfilesFamiliares(parametros),
    persistirEvaluacionFamiliar: (parametros) =>
      repositorio.persistirEvaluacionFamiliar(parametros),
    persistirRevisionFamiliar: (parametros) =>
      repositorio.persistirRevisionFamiliar(parametros),
  };
}
