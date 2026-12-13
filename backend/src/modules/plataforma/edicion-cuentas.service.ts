import type {ContextoEdicionCuenta,PersistenciaEdicionCuentas} from './edicion-cuentas.ports.js';
export function crearServicioEdicionCuentasPlataforma(repo:PersistenciaEdicionCuentas|null){
 function persistencia(){if(!repo)throw new Error('Gestión de plataforma no disponible.');return repo;}
 function cambiarNombreCuentaPlataforma(datos:ContextoEdicionCuenta & {nombreVisible:string}){
  return persistencia().editarNombreDesdePlataforma(datos);
 }
 function cambiarEmailCuentaPlataforma(datos:ContextoEdicionCuenta & {email:string}){
  return persistencia().editarEmailDesdePlataforma(datos);
 }
 function retirarCuentaPlataforma(datos:ContextoEdicionCuenta){
  return persistencia().retirarCuentaDesdePlataforma(datos);
 }
 return {cambiarNombreCuentaPlataforma,cambiarEmailCuentaPlataforma,retirarCuentaPlataforma};
}
