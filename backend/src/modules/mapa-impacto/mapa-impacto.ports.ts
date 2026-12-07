type Filas<T=unknown>={rows:T[]};
type Conteo={rowCount:number|null};
export interface EvidenciaMapa {
 id:string;
 avanceId:string|null;
 titulo:string|null;
 descripcion:string|null;
 tipoMime:string;
 archivoUrl:string|null;
}
export interface PersistenciaMapaImpacto {
 listarProyectos(org:string):Promise<Filas>;
 consultarProyecto(proyectoId:string,org:string):Promise<Filas>;
 consultarActividades(proyectoId:string):Promise<Filas>;
 consultarAvances(proyectoId:string):Promise<Filas>;
 consultarEvidencias(proyectoId:string):Promise<Filas<EvidenciaMapa>>;
 consultarFoto(evidenciaId:string,proyectoId:string,org:string):Promise<Filas<{archivoUrl:string}>>;
 proyectoDeOrganizacion(proyectoId:string,org:string):Promise<Conteo>;
 leerPreferencias(usuario:string,org:string,proyectoId:string):Promise<Filas<{configuracion:unknown}>>;
 guardarPreferencias(usuario:string,org:string,proyectoId:string,tipo:string,valor:unknown):Promise<Conteo>;
}
export interface AlmacenamientoMapaImpacto {
 disponible():boolean;
 firmarLectura(clave:string,segundos:number):Promise<string>;
}
export interface DependenciasMapaImpacto {
 persistencia:PersistenciaMapaImpacto;
 almacenamiento:AlmacenamientoMapaImpacto;
}
