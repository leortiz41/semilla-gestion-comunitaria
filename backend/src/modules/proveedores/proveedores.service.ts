import {randomUUID} from 'node:crypto';
import {tiposBase,type DatosProveedor} from './proveedores.domain.js';

export interface TipoProveedor {
 codigo:string;
 nombre:string;
 descripcion:string|null;
}
export interface ProveedorResumen {
 id:string;
 nombre:string;
 tipo:string;
 categoria:string|null;
 rtn:string|null;
 propietario:string|null;
 direccion:string|null;
 telefono:string|null;
 email:string|null;
 observaciones:string|null;
 activo:boolean;
 creadoEn:Date|string;
}
export interface RepositorioProveedores {
 disponible():boolean;
 tipoExiste(tipo:string,org:string):Promise<boolean>;
 listarTipos(org:string):Promise<TipoProveedor[]>;
 insertarTipo(org:string,codigo:string,nombre:string,descripcion:string):Promise<TipoProveedor>;
 listarProveedores(org:string):Promise<ProveedorResumen[]>;
 insertarProveedor(org:string,d:DatosProveedor):Promise<string>;
 actualizarProveedor(id:string,org:string,d:DatosProveedor,activo:boolean):Promise<boolean>;
}

export function crearServicioProveedores(repo:RepositorioProveedores) {
 return {
  baseDisponible:()=>repo.disponible(),
  async tipoAutorizado(tipo:string,org:string){
   if(tiposBase.some(t=>t.codigo===tipo))return true;
   if(!repo.disponible())return false;
   return repo.tipoExiste(tipo,org);
  },
  async listarTipos(org:string){return [...tiposBase,...await repo.listarTipos(org)];},
  async crearTipo(org:string,nombre:string,descripcion:string){
   const codigo='TIPO_'+randomUUID().replaceAll('-','').slice(0,20).toUpperCase();
   return repo.insertarTipo(org,codigo,nombre,descripcion);
  },
  async listar(org:string){return repo.listarProveedores(org);},
  async crear(org:string,d:DatosProveedor){return repo.insertarProveedor(org,d);},
  async editar(id:string,org:string,d:DatosProveedor,activo:boolean){return repo.actualizarProveedor(id,org,d,activo);},
 };
}
export type ServicioProveedores=ReturnType<typeof crearServicioProveedores>;
