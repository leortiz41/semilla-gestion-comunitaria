import type {Pool} from 'pg';
import type {DatosProveedor} from './proveedores.domain.js';
type DB=Pick<Pool,'query'>;
export function tipoExiste(db:DB,tipo:string,org:string){return db.query('SELECT 1 FROM tipos_proveedor WHERE codigo=$1 AND organizacion_id=$2 AND activo',[tipo,org]);}
export function listarTipos(db:DB,org:string){return db.query(`SELECT codigo,nombre,descripcion FROM tipos_proveedor
       WHERE organizacion_id=$1 AND activo ORDER BY nombre,id`,[org]);}
export function insertarTipo(db:DB,org:string,codigo:string,nombre:string,descripcion:string){return db.query(`INSERT INTO tipos_proveedor(organizacion_id,codigo,nombre,descripcion)
       VALUES($1,$2,$3,NULLIF($4,'')) RETURNING codigo,nombre,descripcion`,[org,codigo,nombre,descripcion]);}
export function listarProveedores(db:DB,org:string){return db.query(`SELECT id,nombre_comercial AS nombre,tipo,categoria,rtn,propietario,direccion,telefono,email,
         observaciones,activo,creado_en AS "creadoEn"
       FROM proveedores WHERE organizacion_id=$1 ORDER BY activo DESC,nombre_comercial,id LIMIT 500`,[org]);}
export function insertarProveedor(db:DB,org:string,d:DatosProveedor){return db.query(`INSERT INTO proveedores(organizacion_id,nombre_comercial,tipo,categoria,rtn,propietario,direccion,telefono,email,observaciones)
       VALUES($1,$2,$3,NULLIF($4,''),NULLIF($5,''),NULLIF($6,''),NULLIF($7,''),NULLIF($8,''),NULLIF($9,''),NULLIF($10,''))
       RETURNING id`,[org,d.nombre,d.tipo,d.categoria,d.rtn,d.propietario,d.direccion,d.telefono,d.email,d.observaciones]);}
export function actualizarProveedor(db:DB,id:string,org:string,d:DatosProveedor,activo:boolean){return db.query(`UPDATE proveedores SET nombre_comercial=$3,tipo=$4,categoria=NULLIF($5,''),rtn=NULLIF($6,''),
         propietario=NULLIF($7,''),direccion=NULLIF($8,''),telefono=NULLIF($9,''),
         email=NULLIF($10,''),observaciones=NULLIF($11,''),activo=$12,actualizado_en=NOW()
       WHERE id=$1 AND organizacion_id=$2`,[id,org,d.nombre,d.tipo,d.categoria,d.rtn,d.propietario,d.direccion,d.telefono,d.email,d.observaciones,activo]);}
