export interface DependenciasDocumentosFamilia {
 baseDisponible():boolean;
 almacenamientoDisponible():boolean;
 consultarDocumentos(familiaId:string,org:string):Promise<{rows:unknown[]}>;
 consultarDocumento(familiaId:string,org:string,documentoId:string):Promise<{rows:{clave:string}[]}>;
 firmarDescarga(clave:string,segundos:number):Promise<string>;
 revisarConAuditoria(familiaId:string,org:string,documentoId:string,estado:string,motivo:string,usuario:string):Promise<{id:string;estado:string}|null>;
}
