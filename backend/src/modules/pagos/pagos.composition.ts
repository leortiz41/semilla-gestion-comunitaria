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
export function componerPagos(db:Pool|null,almacenamiento:AlmacenamientoPagos=almacenamientoPagosR2){

const {listarOpciones,crearContrato}=crearControladoresContrataciones(db?{
 obtenerOpciones:(...args)=>servicio0.obtenerOpciones(db,...args),
 registrarContratacion:(...args)=>servicio0.registrarContratacion(db,...args),
}:null);
const {registrarAbono,confirmarAbono}=crearControladoresDesembolsos(db?{
 registrarDesembolso:(...args)=>servicio1.registrarDesembolso(db,...args),
 confirmarDesembolso:(...args)=>servicio1.confirmarDesembolso(db,...args,almacenamiento),
}:null);
const {adjuntarEvidencia,listarEvidencias,descargarEvidencia,eliminarEvidencia}=crearControladoresEvidenciasPago(db?{
 cargarEvidenciaPago:(...args)=>servicio2.cargarEvidenciaPago(db,...args,almacenamiento),
 consultarEvidenciasPago:(...args)=>servicio2.consultarEvidenciasPago(db,...args),
 descargarEvidenciaPago:(...args)=>servicio2.descargarEvidenciaPago(db,...args,almacenamiento),
 eliminarEvidenciaPago:(...args)=>servicio2.eliminarEvidenciaPago(db,...args,almacenamiento),
}:null);
const {listarHistorialPagos}=crearControladoresHistorialPagos(db?{
 obtenerHistorialPagos:(...args)=>servicio3.obtenerHistorialPagos(db,...args),
}:null);
const {listarResumenPagos}=crearControladoresPagos(db?{
 obtenerResumenFinanciero:(...args)=>servicio4.obtenerResumenFinanciero(db,...args),
}:null);
const {crearSolicitud,revisarSolicitud}=crearControladoresSolicitudes(db?{
 crearSolicitudPago:(...args)=>servicio5.crearSolicitudPago(db,...args),
 revisarSolicitudPago:(...args)=>servicio5.revisarSolicitudPago(db,...args),
}:null);

 return {listarOpciones,crearContrato,registrarAbono,confirmarAbono,adjuntarEvidencia,listarEvidencias,descargarEvidencia,eliminarEvidencia,listarHistorialPagos,listarResumenPagos,crearSolicitud,revisarSolicitud};
}
export const {listarOpciones,crearContrato,registrarAbono,confirmarAbono,adjuntarEvidencia,listarEvidencias,descargarEvidencia,eliminarEvidencia,listarHistorialPagos,listarResumenPagos,crearSolicitud,revisarSolicitud}=componerPagos(databasePool);
