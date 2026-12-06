import type {DependenciasIntegrantes, PersistenciaIntegrantes, TransaccionIntegrantes} from './integrantes-familia.ports.js';
import type {datosIntegrante} from './integrantes-familia.domain.js';
type Datos=ReturnType<typeof datosIntegrante>;
export class ErrorIntegrante extends Error{constructor(public status:number,message:string){super(message);}}
export function crearServicioIntegrantes(dependencias:DependenciasIntegrantes|null){
function baseDisponible(){return !!dependencias;}
function obtenerDependencias(){if(!dependencias)throw Error('Base no disponible');return dependencias;}
function persistencia():PersistenciaIntegrantes{return obtenerDependencias().persistencia;}

async function listar(familiaId:string,org:string){return (await persistencia().consultarIntegrantes(familiaId,org)).rows;}
async function parentescos(){return (await persistencia().consultarParentescos()).rows;}
async function grados(org:string){return (await persistencia().consultarGrados(org)).rows;}
async function crearGrado(org:string,nombre:string,nivel:string){return (await persistencia().insertarGrado(org,nombre,nivel)).rows[0]??null;}
function transaccion<T>(fn:(repo:TransaccionIntegrantes)=>Promise<T>){return obtenerDependencias().transaccion(fn);}
function registrar(familiaId:string,org:string,d:Datos){return transaccion(async repo=>{
 if(!(await repo.bloquearFamilia(familiaId,org)).rows.length)throw new ErrorIntegrante(404,'Familia no disponible.');
 if(d.parentescoId&&!(await repo.validarParentesco(d)).rows.length)throw new ErrorIntegrante(400,'Parentesco inválido.');
 if(d.gradoEstudioId&&!(await repo.validarGrado(d,org)).rows.length)throw new ErrorIntegrante(400,'Grado no disponible.');
 const persona=await repo.insertarPersona(d);
 if(d.esJefeHogar)await repo.quitarJefatura(familiaId);
 const {rows}=await repo.insertarMiembro(familiaId,persona.rows[0].id,d);return {id:rows[0].id};
});}
function editar(miembroId:string,familiaId:string,org:string,d:Datos){return transaccion(async repo=>{
 const {rows:miembros}=await repo.bloquearMiembro(miembroId,familiaId,org);
 if(!miembros.length)throw new ErrorIntegrante(404,'Integrante activo no encontrado.');
 if(d.parentescoId&&!(await repo.validarParentescoEdicion(d)).rowCount)throw new ErrorIntegrante(400,'Parentesco inválido.');
 if(d.gradoEstudioId&&!(await repo.validarGradoEdicion(d,org)).rowCount)throw new ErrorIntegrante(400,'Grado inválido.');
 if(!(await repo.actualizarPersona(miembros[0].personaId,d)).rowCount)throw Error('La persona no está disponible.');
 if(d.esJefeHogar)await repo.quitarJefaturaEdicion(familiaId);
 await repo.actualizarMiembro(miembroId,d);
});}
async function salida(miembroId:string,familiaId:string,org:string){return !!(await persistencia().registrarSalida(miembroId,familiaId,org)).rowCount;}

return {baseDisponible,listar,parentescos,grados,crearGrado,registrar,editar,salida};
}
