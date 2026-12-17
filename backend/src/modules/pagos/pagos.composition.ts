import {notificarPagoAprobado} from '../../infrastructure/notifications/correo.service.js';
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

import type {Pool} from 'pg';
import {almacenamientoPagosR2,type AlmacenamientoPagos} from './almacenamiento-pagos.port.js';
export function componerPagos(db:Pool|null,almacenamiento:AlmacenamientoPagos=almacenamientoPagosR2,encolar?:Parameters<typeof servicio5.revisarSolicitudPago>[6],registrarInterna?:Parameters<typeof servicio5.revisarSolicitudPago>[7],notificarNueva?:Parameters<typeof servicio5.crearSolicitudPago>[3]){

const {listarOpciones,crearContrato}=crearControladoresContrataciones(db?{
 obtenerOpciones:(...args)=>servicio0.obtenerOpciones(db,...args),
 registrarContratacion:(...args)=>servicio0.registrarContratacion(db,...args),
}:null);
const {registrarAbono,confirmarAbono}=crearControladoresDesembolsos(db?{
 registrarDesembolso:(...args)=>servicio1.registrarDesembolso(db,...args),
 confirmarDesembolso:(actor,id,d)=>servicio1.confirmarDesembolso(db,actor,id,d,almacenamiento),
}:null);
const {adjuntarEvidencia,listarEvidencias,descargarEvidencia,eliminarEvidencia}=crearControladoresEvidenciasPago(db?{
 cargarEvidenciaPago:(actor,id,tipo,mime,datos)=>servicio2.cargarEvidenciaPago(db,actor,id,tipo,mime,datos,almacenamiento),
 consultarEvidenciasPago:(...args)=>servicio2.consultarEvidenciasPago(db,...args),
 descargarEvidenciaPago:(actor,pago,id)=>servicio2.descargarEvidenciaPago(db,actor,pago,id,almacenamiento),
 eliminarEvidenciaPago:(actor,pago,id)=>servicio2.eliminarEvidenciaPago(db,actor,pago,id,almacenamiento),
}:null);
const {listarHistorialPagos}=crearControladoresHistorialPagos(db?{
 obtenerHistorialPagos:(...args)=>servicio3.obtenerHistorialPagos(db,...args),
}:null);
const {listarResumenPagos,verSolicitud}=crearControladoresPagos(db?{
 obtenerDetalleSolicitud:(...args)=>servicio4.obtenerDetalleSolicitud(db,...args),
 obtenerResumenFinanciero:(...args)=>servicio4.obtenerResumenFinanciero(db,...args),
}:null);
const {crearSolicitud,revisarSolicitud}=crearControladoresSolicitudes(db?{
 crearSolicitudPago:(actor,datos)=>servicio5.crearSolicitudPago(db,actor,datos,notificarNueva),
 revisarSolicitudPago:(...args)=>servicio5.revisarSolicitudPago(db,...args,process.env.NOTIFICACIONES_ENABLED==='true'?notificarPagoAprobado:undefined,encolar,registrarInterna),
}:null);

 return {listarOpciones,crearContrato,registrarAbono,confirmarAbono,adjuntarEvidencia,listarEvidencias,descargarEvidencia,eliminarEvidencia,listarHistorialPagos,listarResumenPagos,verSolicitud,crearSolicitud,revisarSolicitud};
}
export const {listarOpciones,crearContrato,registrarAbono,confirmarAbono,adjuntarEvidencia,listarEvidencias,descargarEvidencia,eliminarEvidencia,listarHistorialPagos,listarResumenPagos,verSolicitud,crearSolicitud,revisarSolicitud}=componerPagos(databasePool);
