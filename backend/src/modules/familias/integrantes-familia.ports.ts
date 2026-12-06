import type { datosIntegrante } from './integrantes-familia.domain.js';
type Datos = ReturnType<typeof datosIntegrante>;
type Filas<T = unknown> = { rows: T[] };
type Conteo = { rowCount: number | null };
export interface PersistenciaIntegrantes {
 consultarIntegrantes(familiaId:string,org:string):Promise<Filas>;
 consultarParentescos():Promise<Filas>;
 consultarGrados(org:string):Promise<Filas>;
 insertarGrado(org:string,nombre:string,nivel:string):Promise<Filas>;
 registrarSalida(miembroId:string,familiaId:string,org:string):Promise<Conteo>;
}
export interface TransaccionIntegrantes {
 bloquearFamilia(familiaId:string,org:string):Promise<Filas>;
 validarParentesco(d:Datos):Promise<Filas>;
 validarGrado(d:Datos,org:string):Promise<Filas>;
 insertarPersona(d:Datos):Promise<Filas<{id:string}>>;
 quitarJefatura(familiaId:string):Promise<unknown>;
 insertarMiembro(familiaId:string,personaId:string,d:Datos):Promise<Filas<{id:string}>>;
 bloquearMiembro(miembroId:string,familiaId:string,org:string):Promise<Filas<{personaId:string}>>;
 validarParentescoEdicion(d:Datos):Promise<Conteo>;
 validarGradoEdicion(d:Datos,org:string):Promise<Conteo>;
 actualizarPersona(personaId:string,d:Datos):Promise<Conteo>;
 quitarJefaturaEdicion(familiaId:string):Promise<unknown>;
 actualizarMiembro(miembroId:string,d:Datos):Promise<unknown>;
}
export interface DependenciasIntegrantes {
 persistencia: PersistenciaIntegrantes;
 transaccion<T>(fn:(repo:TransaccionIntegrantes)=>Promise<T>):Promise<T>;
}
