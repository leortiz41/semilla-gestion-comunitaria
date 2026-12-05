import {randomUUID} from 'node:crypto';
import {databasePool} from '../../config/database.js';
import {tiposBase,type DatosProveedor} from './proveedores.domain.js';
import * as repo from './proveedores.repository.js';
export function baseDisponible(){return !!databasePool;}
function pool(){if(!databasePool)throw Error('Base de datos no disponible.');return databasePool;}
export async function tipoAutorizado(tipo:string,org:string){
 if(tiposBase.some(t=>t.codigo===tipo))return true;
 if(!databasePool)return false;
 return Boolean((await repo.tipoExiste(databasePool,tipo,org)).rowCount);
}
export async function listarTipos(org:string){return [...tiposBase,...(await repo.listarTipos(pool(),org)).rows];}
export async function crearTipo(org:string,nombre:string,descripcion:string){
 const codigo='TIPO_'+randomUUID().replaceAll('-','').slice(0,20).toUpperCase();
 return (await repo.insertarTipo(pool(),org,codigo,nombre,descripcion)).rows[0];
}
export async function listar(org:string){return (await repo.listarProveedores(pool(),org)).rows;}
export async function crear(org:string,d:DatosProveedor){return (await repo.insertarProveedor(pool(),org,d)).rows[0].id;}
export async function editar(id:string,org:string,d:DatosProveedor,activo:boolean){return Boolean((await repo.actualizarProveedor(pool(),id,org,d,activo)).rowCount);}
