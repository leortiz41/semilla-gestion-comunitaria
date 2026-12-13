import type {Nodo,DatosContrato} from './contratos.domain.js';
type Filas<T=unknown>={rows:T[]};
type Version={id:string;version:number};
type Conteo={rowCount:number|null};
export interface ConsultasContratos {
 organizacion(org:string):Promise<Filas>;
 proyectos(org:string):Promise<Filas>;
 proveedores(org:string):Promise<Filas>;
 personal(org:string):Promise<Filas>;
 plantillas(org:string):Promise<Filas>;
 documentos(org:string):Promise<Filas>;
}
export interface TransaccionContratos {
 crearPlantilla(org:string,nombre:string,contenido:Nodo,usuario:string):Promise<Filas<Version>>;
 editarPlantilla(id:string,org:string,version:number,contenido:Nodo):Promise<Filas<Version>>;
 crearDocumento(org:string,d:DatosContrato,usuario:string):Promise<Filas<Version>>;
 editarDocumento(id:string,org:string,version:number,titulo:string,contenido:Nodo,usuario:string):Promise<Filas<Version>>;
 proyecto(id:string,org:string):Promise<Conteo>;
 proveedor(id:string,org:string):Promise<Conteo>;
 trabajador(id:string,proyectoId:string,org:string):Promise<Conteo>;
 plantilla(id:string,org:string):Promise<Conteo>;
 versionInicial(id:string,contenido:Nodo,usuario:string):Promise<unknown>;
 guardarVersion(id:string,version:number,contenido:Nodo,usuario:string):Promise<unknown>;
 auditar(usuario:string,accion:string,tabla:string,id:string,valores:object):Promise<unknown>;
}
export interface DependenciasContratos {
 consultas:ConsultasContratos;
 transaccion<T>(fn:(repo:TransaccionContratos)=>Promise<T>):Promise<T>;
}
