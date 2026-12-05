export interface CasosUsoAuditoria {
 resumen(org:string,filtros:Record<string,unknown>):Promise<unknown>;
 eventos(org:string,filtros:Record<string,unknown>):Promise<unknown>;
 exportar(org:string,filtros:Record<string,unknown>):Promise<string>;
}
