type Filas<T=Record<string,unknown>>={rows:T[]};
export interface PersistenciaPlataforma {
 consultarSuperadministradorVigente(usuarioId:string):Promise<Filas>;
 consultarDashboardPlataforma():Promise<Filas>;
 consultarOrganizacionesPlataforma():Promise<Filas>;
}
