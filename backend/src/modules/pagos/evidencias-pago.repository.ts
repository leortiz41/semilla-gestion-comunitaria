import type {Pool,PoolClient} from 'pg';
import type {TipoEvidenciaPago,MimeEvidenciaPago} from './evidencias-pago.domain.js';
type DB=Pick<Pool,'query'>;
const alcance=`FROM pagos pa JOIN solicitudes_pago sp ON sp.id=pa.solicitud_pago_id JOIN proyectos p ON p.id=sp.proyecto_id JOIN comunidades c ON c.id=p.comunidad_id`;
export async function buscarPagoEvidencia(db:DB,id:string,org:string){
 const {rows}=await db.query(`SELECT pa.id,pa.estado_pago ${alcance} WHERE pa.id=$1 AND c.organizacion_id=$2`,[id,org]);return rows[0] as {id:string;estado_pago:string}|undefined;
}
export async function bloquearPagoEvidencia(db:PoolClient,id:string,org:string){
 const {rows}=await db.query(`SELECT pa.id,pa.estado_pago ${alcance} WHERE pa.id=$1 AND c.organizacion_id=$2 FOR UPDATE OF pa`,[id,org]);return rows[0] as {id:string;estado_pago:string}|undefined;
}
export async function listarEvidenciasPago(db:DB,id:string,org:string){
 const {rows}=await db.query(`SELECT e.id,e.tipo,e.tipo_mime AS mime,e.tamano_bytes AS "tamano",e.creado_en AS "creadoEn" ${alcance} JOIN evidencias_desembolso e ON e.pago_id=pa.id WHERE pa.id=$1 AND c.organizacion_id=$2 ORDER BY e.creado_en DESC,e.id DESC`,[id,org]);return rows;
}
export async function guardarEvidenciaPago(db:PoolClient,d:{id:string;pagoId:string;usuario:string;tipo:TipoEvidenciaPago;clave:string;mime:MimeEvidenciaPago;tamano:number}){
 await db.query(`INSERT INTO evidencias_desembolso(id,pago_id,registrado_por_usuario_id,tipo,clave_r2,tipo_mime,tamano_bytes) VALUES($1,$2,$3,$4,$5,$6,$7)`,[d.id,d.pagoId,d.usuario,d.tipo,d.clave,d.mime,d.tamano]);
}
export async function buscarEvidenciaPago(db:DB,pagoId:string,id:string,org:string){
 const {rows}=await db.query(`SELECT e.clave_r2 AS clave,e.tipo_mime AS mime,e.tamano_bytes AS tamano,e.tipo ${alcance} JOIN evidencias_desembolso e ON e.pago_id=pa.id WHERE pa.id=$1 AND e.id=$2 AND c.organizacion_id=$3`,[pagoId,id,org]);return rows[0] as {clave:string;mime:MimeEvidenciaPago;tamano:number;tipo:string}|undefined;
}

export async function retirarEvidenciaPago(db:PoolClient,pagoId:string,id:string){
 const r=await db.query('DELETE FROM evidencias_desembolso WHERE pago_id=$1 AND id=$2',[pagoId,id]);
 return r.rowCount===1;
}
