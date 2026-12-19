// Contratos HTTP de casos de uso: excluyen la conexión de persistencia.
// Los tipos de entrada y salida se conservan a partir de los servicios existentes.
type SinConexion<F> = F extends (db:infer _DB,...args:infer A)=>infer R ? (...args:A)=>R : never;
type SinAlmacenamiento<F> = F extends (db:infer _DB,...args:infer A)=>infer R ? Required<A> extends [...infer P,unknown] ? (...args:P)=>R : never : never;
export interface CasosUsoContrataciones {
 obtenerOpciones:SinConexion<typeof import('./contrataciones.service.js').obtenerOpciones>;
 registrarContratacion:SinConexion<typeof import('./contrataciones.service.js').registrarContratacion>;
}
export interface CasosUsoDesembolsos {
 registrarDesembolso:SinConexion<typeof import('./desembolsos.service.js').registrarDesembolso>;
 confirmarDesembolso:SinAlmacenamiento<typeof import('./desembolsos.service.js').confirmarDesembolso>;
}
export interface CasosUsoEvidenciasPago {
 cargarEvidenciaPago:SinAlmacenamiento<typeof import('./evidencias-pago.service.js').cargarEvidenciaPago>;
 consultarEvidenciasPago:SinConexion<typeof import('./evidencias-pago.service.js').consultarEvidenciasPago>;
 descargarEvidenciaPago:SinAlmacenamiento<typeof import('./evidencias-pago.service.js').descargarEvidenciaPago>;
 eliminarEvidenciaPago:SinAlmacenamiento<typeof import('./evidencias-pago.service.js').eliminarEvidenciaPago>;
}
export interface CasosUsoHistorialPagos {
 obtenerHistorialPagos:SinConexion<typeof import('./historial-pagos.service.js').obtenerHistorialPagos>;
}
export interface CasosUsoPagos {
 obtenerDetalleSolicitud:SinConexion<typeof import('./pagos.service.js').obtenerDetalleSolicitud>;
 obtenerResumenFinanciero:SinConexion<typeof import('./pagos.service.js').obtenerResumenFinanciero>;
}
export interface CasosUsoSolicitudes {
 crearSolicitudPago:SinConexion<typeof import('./solicitudes.service.js').crearSolicitudPago>;
 revisarSolicitudPago:(actor:Parameters<typeof import('./solicitudes.service.js').revisarSolicitudPago>[1],id:string,estado:'APROBADA'|'RECHAZADA',motivo:string)=>ReturnType<typeof import('./solicitudes.service.js').revisarSolicitudPago>;
}
