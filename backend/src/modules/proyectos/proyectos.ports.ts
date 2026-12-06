// Contratos de casos de uso sin conexión de persistencia.
type SinConexion<F> = F extends (db:infer _DB,...args:infer A)=>infer R ? (...args:A)=>R : never;
export interface CasosUsoAvances {
  registrarAvanceActividad: SinConexion<typeof import('./avances-actividad.service.js').registrarAvanceActividad>;
  editarAvanceActividad: SinConexion<typeof import('./avances-actividad.service.js').editarAvanceActividad>;
  transicionarAvanceActividad: SinConexion<typeof import('./avances-actividad.service.js').transicionarAvanceActividad>;
  comprobarTipoDeMetaAvance: SinConexion<typeof import('./avances-actividad.service.js').comprobarTipoDeMetaAvance>;
  consultarExcesoDeMeta: SinConexion<typeof import('./avances-actividad.service.js').consultarExcesoDeMeta>;
}
export interface CasosUsoCierreProyecto {
  consultarEstadoCierre: SinConexion<typeof import('./cierre-proyecto.service.js').consultarEstadoCierre>;
  ejecutarFinalizacionProyecto: SinConexion<typeof import('./cierre-proyecto.service.js').ejecutarFinalizacionProyecto>;
  ejecutarReaperturaProyecto: SinConexion<typeof import('./cierre-proyecto.service.js').ejecutarReaperturaProyecto>;
}
export interface CasosUsoConsultasProyectos {
  obtenerCatalogoInstitucional: SinConexion<typeof import('./consultas-proyectos.service.js').obtenerCatalogoInstitucional>;
  obtenerRevisionPendienteInstitucional: SinConexion<typeof import('./consultas-proyectos.service.js').obtenerRevisionPendienteInstitucional>;
}
export interface CasosUsoPlanificacionActividad {
  guardarPlanificacionActividad: SinConexion<typeof import('./planificacion-actividad.service.js').guardarPlanificacionActividad>;
}
