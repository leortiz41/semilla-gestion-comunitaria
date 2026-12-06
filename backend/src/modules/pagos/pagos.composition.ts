import {databasePool} from '../../config/database.js';
import {crearControladoresContrataciones} from './contrataciones.controller.js';
import * as servicio0 from './contrataciones.service.js';
import {crearControladoresDesembolsos} from './desembolsos.controller.js';
import * as servicio1 from './desembolsos.service.js';
import {crearControladoresEvidenciasPago} from './evidencias-pago.controller.js';
import * as servicio2 from './evidencias-pago.service.js';
import {crearControladoresHistorialPagos} from './historial-pagos.controller.js';
import * as servicio3 from './historial-pagos.service.js';
import {crearControladoresPagos} from './pagos.controller.js';
import * as servicio4 from './pagos.service.js';
import {crearControladoresSolicitudes} from './solicitudes.controller.js';
import * as servicio5 from './solicitudes.service.js';

const db=databasePool;
export const {listarOpciones,crearContrato}=crearControladoresContrataciones(db?{
 obtenerOpciones:(...args)=>servicio0.obtenerOpciones(db,...args),
 registrarContratacion:(...args)=>servicio0.registrarContratacion(db,...args),
}:null);
export const {registrarAbono,confirmarAbono}=crearControladoresDesembolsos(db?{
 registrarDesembolso:(...args)=>servicio1.registrarDesembolso(db,...args),
 confirmarDesembolso:(...args)=>servicio1.confirmarDesembolso(db,...args),
}:null);
export const {adjuntarEvidencia,listarEvidencias,descargarEvidencia,eliminarEvidencia}=crearControladoresEvidenciasPago(db?{
 cargarEvidenciaPago:(...args)=>servicio2.cargarEvidenciaPago(db,...args),
 consultarEvidenciasPago:(...args)=>servicio2.consultarEvidenciasPago(db,...args),
 descargarEvidenciaPago:(...args)=>servicio2.descargarEvidenciaPago(db,...args),
 eliminarEvidenciaPago:(...args)=>servicio2.eliminarEvidenciaPago(db,...args),
}:null);
export const {listarHistorialPagos}=crearControladoresHistorialPagos(db?{
 obtenerHistorialPagos:(...args)=>servicio3.obtenerHistorialPagos(db,...args),
}:null);
export const {listarResumenPagos}=crearControladoresPagos(db?{
 obtenerResumenFinanciero:(...args)=>servicio4.obtenerResumenFinanciero(db,...args),
}:null);
export const {crearSolicitud,revisarSolicitud}=crearControladoresSolicitudes(db?{
 crearSolicitudPago:(...args)=>servicio5.crearSolicitudPago(db,...args),
 revisarSolicitudPago:(...args)=>servicio5.revisarSolicitudPago(db,...args),
}:null);
