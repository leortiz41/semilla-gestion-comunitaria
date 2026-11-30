import type {Pool} from 'pg';
import type {FiltrosHistorial} from './historial-pagos.domain.js';
export async function consultarHistorialPagos(db:Pick<Pool,'query'>,org:string,f:FiltrosHistorial){
 const args:unknown[]=[org];
 const condiciones=['c.organizacion_id=$1'];
 const agregar=(sql:string,v:string)=>{args.push(v);condiciones.push(sql.replace('?', '$'+args.length));};
 if(f.busqueda)agregar("strpos(lower(p.nombre),lower(?::text))>0",f.busqueda);
 if(f.estado)agregar('pa.estado_pago=?',f.estado);
 if(f.desde)agregar('pa.fecha_pago>=?::date',f.desde);
 if(f.hasta)agregar('pa.fecha_pago<=?::date',f.hasta);
 const alcance=`FROM pagos pa JOIN solicitudes_pago sp ON sp.id=pa.solicitud_pago_id JOIN proyectos p ON p.id=sp.proyecto_id JOIN comunidades c ON c.id=p.comunidad_id WHERE ${condiciones.join(' AND ')}`;
 const {rows}=await db.query(`WITH filtrados AS (
 SELECT pa.id,pa.solicitud_pago_id AS "solicitudId",pa.monto,pa.fecha_pago,pa.estado_pago AS estado,pa.metodo_pago AS metodo,pa.fecha_entrega::text AS "fechaEntrega",pa.receptor_entrega AS receptor,pa.autoconfirmado,p.nombre AS proyecto
 ${alcance}
 ), totales AS (
 SELECT count(*)::int AS total,COALESCE(sum(monto) FILTER(WHERE estado='REGISTRADO'),0)::float8 AS registrado,COALESCE(sum(monto) FILTER(WHERE estado='CONFIRMADO'),0)::float8 AS confirmado FROM filtrados
 ), pagina AS (
 SELECT id,"solicitudId",monto::float8 AS monto,fecha_pago::text AS fecha,estado,metodo,"fechaEntrega",receptor,autoconfirmado,proyecto FROM filtrados ORDER BY fecha_pago DESC,id DESC LIMIT $${args.length+1} OFFSET $${args.length+2}
 ) SELECT totales.*,COALESCE((SELECT json_agg(pagina ORDER BY fecha DESC,id DESC) FROM pagina),'[]'::json) AS pagos FROM totales`,[...args,f.limite,(f.pagina-1)*f.limite]);
 return rows[0] as {total:number;registrado:number;confirmado:number;pagos:unknown[]};
}
