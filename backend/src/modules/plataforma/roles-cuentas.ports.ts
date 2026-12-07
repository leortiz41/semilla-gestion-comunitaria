export type ResultadoCambioRolesPlataforma =
  | { estado: 'CUENTA_INACTIVA' }
  | { estado: 'CUENTA_PROTEGIDA' }
  | { estado: 'ULTIMO_ADMINISTRADOR' }
  | { estado: 'ROLES_NO_DISPONIBLES' }
  | { estado: 'ACTUALIZADO'; roles: string[] };

export interface DatosCambioRolesPlataforma {
 organizacionId:string;
 usuarioId:string;
 roles:string[];
 operadorId:string;
}
export interface PersistenciaRolesCuentas {
 cambiarRolesDesdePlataforma(datos:DatosCambioRolesPlataforma):Promise<ResultadoCambioRolesPlataforma>;
}
