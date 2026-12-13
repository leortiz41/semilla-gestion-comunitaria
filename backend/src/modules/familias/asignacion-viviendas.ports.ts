type Filas<T=unknown>={rows:T[]};
type Resultado<T=unknown>=Filas<T>&{rowCount:number|null};
export interface ConsultasViviendas {
 familias(org:string):Promise<Filas>;
 brigadas(org:string):Promise<Filas>;
 proyectos(org:string):Promise<Filas>;
 cuentas(org:string):Promise<Filas>;
}
export interface TransaccionViviendas {
 bloquearFamilia(familiaId:string,org:string):Promise<Resultado<{comunidad:string}>>;
 bloquearBrigada(brigadaId:string,org:string):Promise<Resultado<{donante_id:string}>>;
 consultarCuenta(cuentaId:string,org:string):Promise<Resultado>;
 crearProyecto(comunidad:string,nombre:string,fechaInicio:string):Promise<Filas<{id:string}>>;
 bloquearProyecto(proyectoId:string,comunidad:string,org:string):Promise<Resultado>;
 crearPerfil(familiaId:string,destino:string,numeroIntegrantes:number,nivelRiesgo:string,habitaciones:number):Promise<Resultado<{id:string}>>;
 vincularBrigada(brigadaId:string,destino:string):Promise<unknown>;
 vincularDonante(destino:string,donanteId:string):Promise<unknown>;
 asignarBrigada(perfilId:string,brigadaId:string,usuario:string):Promise<unknown>;
 vincularCuenta(cuentaId:string,brigadaId:string,usuario:string):Promise<unknown>;
 sincronizarAccesos(brigadaId:string,org:string):Promise<unknown>;
 auditar(usuario:string,perfilId:string,datos:unknown):Promise<unknown>;
}
export interface DependenciasViviendas {
 consultas:ConsultasViviendas;
 transaccion<T>(fn:(repo:TransaccionViviendas)=>Promise<T>):Promise<T>;
}
