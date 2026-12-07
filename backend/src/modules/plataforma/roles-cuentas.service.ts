import type {DatosCambioRolesPlataforma,PersistenciaRolesCuentas} from './roles-cuentas.ports.js';
export function crearServicioRolesCuentasPlataforma(repo:PersistenciaRolesCuentas|null){
 function actualizarRolesDesdePlataforma(datos:DatosCambioRolesPlataforma){
  if(!repo)throw new Error('Gestión de plataforma no disponible.');
  return repo.cambiarRolesDesdePlataforma(datos);
 }
 return {actualizarRolesDesdePlataforma};
}
