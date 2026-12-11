import type {ClienteInicializacion,ConjuntoConexionesInicializacion,EstadoInicializacion} from './inicializacion.domain.js';

type DB=Pick<ClienteInicializacion,'query'>;
type Resultado<Fila extends object=Record<string,unknown>>=Promise<{rows:Fila[]}>;

export interface PersistenciaInicializacion {
 bloquearEstado(db:DB):Resultado<EstadoInicializacion>;
 buscarSuperadmin(db:DB):Resultado<{id:string}>;
 consumirExistente(db:DB,id:string):Resultado;
 guardarIntento(db:DB,intentos:number,inicio:Date|null,bloqueadoHasta:Date|null,ahora:Date):Resultado;
 consultarEstado(db:DB):Resultado<Pick<EstadoInicializacion,'consumido_en'>>;
 consultarSuperadmin(db:DB):Resultado;
 bloquearOrganizacion(db:DB,slug:string):Resultado<{id:string}>;
 consultarRol(db:DB):Resultado<{id:string}>;
 consultarCorreo(db:DB,correo:string):Resultado;
 insertarUsuario(db:DB,correo:string,hash:string,org:string):Resultado<{id:string}>;
 insertarRol(db:DB,usuario:string,rol:string):Resultado;
 auditarInicializacion(db:DB,usuario:string,valores:string,ip:string|null,agente:string|null):Resultado;
 consumirInicializacion(db:DB,usuario:string):Resultado;
}
export interface ConfiguracionInicializacion {
 conexiones:ConjuntoConexionesInicializacion|null;
 secretoInstalacion?:string;
 identificadorOrganizacion?:string;
}
