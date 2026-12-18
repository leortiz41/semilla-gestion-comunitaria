export type RegistroDocumentoFamilia={id:string;familia:string;org:string;usuario:string;tipo:string;mime:string;clave:string;nombre:string;tamano:number};
export interface DependenciasDocumentosFamilia {
 baseDisponible():boolean;
 retirarConAuditoria(familia:string,org:string,id:string,usuario:string):Promise<{clave:string}|null>;
 familiaDisponible(familia:string,org:string):Promise<boolean>;
 cargarObjeto(clave:string,mime:string,datos:Buffer):Promise<void>;
 eliminarObjeto(clave:string):Promise<void>;
 registrarConAuditoria(d:RegistroDocumentoFamilia):Promise<boolean>;
 almacenamientoDisponible():boolean;
 consultarDocumentos(familiaId:string,org:string):Promise<{rows:unknown[]}>;
 consultarDocumento(familiaId:string,org:string,documentoId:string):Promise<{rows:{clave:string}[]}>;
 firmarDescarga(clave:string,segundos:number):Promise<string>;
 revisarConAuditoria(familiaId:string,org:string,documentoId:string,estado:string,motivo:string,usuario:string):Promise<{id:string;estado:string}|null>;
}
