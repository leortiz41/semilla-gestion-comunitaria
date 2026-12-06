import { crearControladoresAdministracionDonantes } from './administracion-donantes.controller.js';
import * as servicio1 from './administracion-donantes.service.js';
import { crearControladoresBrigadas } from './brigadas.controller.js';
import * as servicio2 from './brigadas.service.js';
import { crearControladoresAccesosDonantes } from './accesos-donantes.controller.js';
import * as servicio0 from './accesos-donantes.service.js';
import { crearControladoresPortalDonantes } from './portal-donantes.controller.js';
import * as servicio3 from './portal-donantes.service.js';

import { databasePool } from '../../config/database.js';
import type {Pool} from 'pg';
export function componerDonantes(db:Pool|null){

const {crearCuentaAccesoDonante,actualizarAsignacionProyectoDonante,actualizarVisibilidadEvidenciaDonante,obtenerFichasDonantes}=crearControladoresAccesosDonantes(db?{
 crearCuentaDonante:(...args)=>servicio0.crearCuentaDonante(db,...args),
 guardarAsignacionProyecto:(...args)=>servicio0.guardarAsignacionProyecto(db,...args),
 publicarEvidenciaDonante:(...args)=>servicio0.publicarEvidenciaDonante(db,...args),
 listarFichasDonantes:(...args)=>servicio0.listarFichasDonantes(db,...args),
}:null);
const {obtenerAdministracionDonantes,guardarFichaDonante,modificarEstadoDonante}=crearControladoresAdministracionDonantes(db?{
 listarAccesosDonantes:(...args)=>servicio1.listarAccesosDonantes(db,...args),
 crearFichaDonante:(...args)=>servicio1.crearFichaDonante(db,...args),
 actualizarEstadoDonante:(...args)=>servicio1.actualizarEstadoDonante(db,...args),
}:null);
const {guardarBrigadaDonante}=crearControladoresBrigadas(db?{
 guardarBrigada:(...args)=>servicio2.guardarBrigada(db,...args),
}:null);
const {listarProyectosAutorizadosDonante,obtenerMapaAutorizadoDonante,obtenerImpactoFamiliarAutorizado}=crearControladoresPortalDonantes(db?{
 listarProyectosPortal:(...args)=>servicio3.listarProyectosPortal(db,...args),
 obtenerMapaPortal:(...args)=>servicio3.obtenerMapaPortal(db,...args),
 obtenerImpactoFamiliarPortal:(...args)=>servicio3.obtenerImpactoFamiliarPortal(db,...args),
}:null);


return {crearCuentaAccesoDonante,actualizarAsignacionProyectoDonante,actualizarVisibilidadEvidenciaDonante,obtenerFichasDonantes,obtenerAdministracionDonantes,guardarFichaDonante,modificarEstadoDonante,guardarBrigadaDonante,listarProyectosAutorizadosDonante,obtenerMapaAutorizadoDonante,obtenerImpactoFamiliarAutorizado};
}
export const {crearCuentaAccesoDonante,actualizarAsignacionProyectoDonante,actualizarVisibilidadEvidenciaDonante,obtenerFichasDonantes,obtenerAdministracionDonantes,guardarFichaDonante,modificarEstadoDonante,guardarBrigadaDonante,listarProyectosAutorizadosDonante,obtenerMapaAutorizadoDonante,obtenerImpactoFamiliarAutorizado}=componerDonantes(databasePool);
