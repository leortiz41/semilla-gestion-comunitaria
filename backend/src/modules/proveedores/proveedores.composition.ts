import {databasePool} from '../../config/database.js';
import {crearServicioProveedores,type RepositorioProveedores} from './proveedores.service.js';
import {crearControladoresProveedores} from './proveedores.controller.js';
import * as repo from './proveedores.repository.js';

function pool(){
 if(!databasePool)throw Error('Base de datos no disponible.');
 return databasePool;
}
const persistencia:RepositorioProveedores={
 disponible:()=>!!databasePool,
 tipoExiste:async(tipo,org)=>Boolean((await repo.tipoExiste(pool(),tipo,org)).rowCount),
 listarTipos:async(org)=>(await repo.listarTipos(pool(),org)).rows,
 insertarTipo:async(org,codigo,nombre,descripcion)=>(await repo.insertarTipo(pool(),org,codigo,nombre,descripcion)).rows[0],
 listarProveedores:async(org)=>(await repo.listarProveedores(pool(),org)).rows,
 insertarProveedor:async(org,d)=>(await repo.insertarProveedor(pool(),org,d)).rows[0].id,
 actualizarProveedor:async(id,org,d,activo)=>Boolean((await repo.actualizarProveedor(pool(),id,org,d,activo)).rowCount),
};
export const servicioProveedores=crearServicioProveedores(persistencia);
export const controladoresProveedores=crearControladoresProveedores(servicioProveedores);
