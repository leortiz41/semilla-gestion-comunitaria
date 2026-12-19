import type {Pool} from 'pg';
import type {AccesoSolicitudes} from '../../domain/autorizacion-pagos.js';
type DB=Pick<Pool,'query'>;
export async function registrarRevisionPago(db:DB,org:string,usuario:string,id:string,estado:'APROBADA'|'RECHAZADA'){
 const tipo=estado==='APROBADA'?'PAGO_APROBADO':'PAGO_RECHAZADO';
 const titulo=estado==='APROBADA'?'Solicitud de pago aprobada':'Solicitud de pago rechazada';
 const {rowCount}=await db.query(`INSERT INTO notificaciones_internas(organizacion_id,usuario_id,tipo,titulo,mensaje,referencia_id,clave_idempotencia)
 SELECT organizacion_id,id,$4::varchar,$5::varchar,$6::text,$3::uuid,$7::varchar FROM usuarios
 WHERE organizacion_id=$1 AND id=$2 AND activo
 ON CONFLICT(organizacion_id,usuario_id,clave_idempotencia) DO NOTHING`,[org,usuario,id,tipo,titulo,titulo+'. Consulta el módulo de Pagos.',tipo+':'+id]);
 return rowCount??0;
}
const tiposPago = new Set(['PAGO_SOLICITADO','PAGO_APROBADO','PAGO_RECHAZADO']);

async function destinosPagos(db:DB,org:string,usuario:string,ids:string[],acceso:AccesoSolicitudes){
 const destinos=new Map<string,{solicitudId:string;concepto:string;proyecto:string;estado:string}>();
 if(!ids.length||acceso==='ninguno')return destinos;
 // El motivo, los datos del beneficiario y los importes se consultan únicamente en Pagos.
 const {rows}=await db.query(`SELECT n.id, s.id AS "solicitudId", s.concepto, p.nombre AS proyecto, s.estado
   FROM notificaciones_internas n
   JOIN solicitudes_pago s ON s.id=n.referencia_id
   JOIN proyectos p ON p.id=s.proyecto_id
   JOIN comunidades c ON c.id=p.comunidad_id AND c.organizacion_id=n.organizacion_id
   WHERE n.organizacion_id=$1 AND n.usuario_id=$2 AND n.id=ANY($3::uuid[])
     AND ((n.tipo='PAGO_SOLICITADO' AND $4::boolean)
       OR (n.tipo IN ('PAGO_APROBADO','PAGO_RECHAZADO') AND s.solicitado_por_usuario_id=n.usuario_id))`,
   [org,usuario,ids,acceso==='gestion']);
 for(const {id,solicitudId,concepto,proyecto,estado} of rows){
   destinos.set(id,{solicitudId,concepto,proyecto,estado});
 }
 return destinos;
}

export async function bandejaInterna(db:DB,org:string,usuario:string,accesoPagos:AccesoSolicitudes='ninguno'){
 const [lista,total]=await Promise.all([
 db.query(`SELECT id,tipo,titulo,mensaje,referencia_id AS "referenciaId",creado_en AS "creadoEn",leido_en AS "leidoEn"
 FROM notificaciones_internas WHERE organizacion_id=$1 AND usuario_id=$2 ORDER BY creado_en DESC,id DESC LIMIT 30`,[org,usuario]),
 db.query<{cantidad:number}>(`SELECT COUNT(*)::int AS cantidad FROM notificaciones_internas WHERE organizacion_id=$1 AND usuario_id=$2 AND leido_en IS NULL`,[org,usuario])
 ]);
 return {notificaciones:await resolverDestinos(db,org,usuario,lista.rows,accesoPagos),noLeidas:total.rows[0]?.cantidad??0};
}
async function resolverDestinos(db:DB,org:string,usuario:string,filas:Record<string,any>[],accesoPagos:AccesoSolicitudes){
 const ids = (tipos:Set<string>) => filas.filter(n => tipos.has(n.tipo)).map(n => n.id);
 const [proyectos,pagos] = await Promise.all([
   destinosProyectos(db,org,usuario,ids(tiposProyecto)),
   destinosPagos(db,org,usuario,ids(tiposPago),accesoPagos),
 ]);
 const notificaciones = filas.map(n => {
   if(tiposProyecto.has(n.tipo))return {...n,destinoProyecto:proyectos.get(n.id)??null};
   if(tiposPago.has(n.tipo))return {...n,destinoPago:pagos.get(n.id)??null};
   return n;
 });
 return notificaciones;
}
export async function marcarInterna(db:DB,org:string,usuario:string,id:string|null){
 const {rowCount}=await db.query(`UPDATE notificaciones_internas SET leido_en=COALESCE(leido_en,NOW())
 WHERE organizacion_id=$1 AND usuario_id=$2 AND ($3::uuid IS NULL OR id=$3) AND leido_en IS NULL`,[org,usuario,id]);
 return rowCount??0;
}

/** Replica los requisitos de la ruta de revisión: roles activos y ambos permisos efectivos. */
export async function registrarNuevaSolicitudPago(db:DB,org:string,solicitante:string,id:string){
 const {rowCount}=await db.query(`INSERT INTO notificaciones_internas(organizacion_id,usuario_id,tipo,titulo,mensaje,referencia_id,clave_idempotencia)
 SELECT u.organizacion_id,u.id,'PAGO_SOLICITADO','Nueva solicitud de pago','Hay una solicitud pendiente de revisión. Consulta el módulo de Pagos.',$3::uuid,$4::varchar
 FROM usuarios u JOIN organizaciones o ON o.id=u.organizacion_id AND o.activo
 WHERE u.organizacion_id=$1::uuid AND u.activo AND u.id<>$2::uuid
 AND EXISTS (SELECT 1 FROM usuarios_roles ur JOIN roles r ON r.id=ur.rol_id AND r.activo
 WHERE ur.usuario_id=u.id AND r.nombre IN ('ADMINISTRADOR','COORDINADOR'))
 AND NOT EXISTS (SELECT 1 FROM usuarios_roles ur JOIN roles r ON r.id=ur.rol_id AND r.activo
 WHERE ur.usuario_id=u.id AND r.nombre IN ('DONANTE','CONSULTA'))
 AND 2=(SELECT COUNT(DISTINCT p.codigo) FROM usuarios_roles ur
 JOIN roles r ON r.id=ur.rol_id AND r.activo JOIN roles_permisos rp ON rp.rol_id=r.id
 JOIN permisos p ON p.id=rp.permiso_id
 WHERE ur.usuario_id=u.id AND p.codigo IN ('pagos.ver','pagos.gestionar')
 AND NOT EXISTS (SELECT 1 FROM organizaciones_roles_permisos_restringidos b WHERE b.organizacion_id=u.organizacion_id AND b.rol_id=r.id AND b.permiso_id=p.id)
 AND NOT EXISTS (SELECT 1 FROM usuarios_permisos_restringidos b WHERE b.organizacion_id=u.organizacion_id AND b.usuario_id=u.id AND b.permiso_id=p.id))
 ON CONFLICT(organizacion_id,usuario_id,clave_idempotencia) DO NOTHING`,[org,solicitante,id,'PAGO_SOLICITADO:'+id]);
 return rowCount??0;
}


/** Un aviso por transición auditada, no por avance: permite ciclos de revisión sucesivos. */
export async function registrarEventoAvance(db:DB,org:string,auditoriaId:string){
 const {rowCount}=await db.query(`WITH evento AS (
   SELECT b.id AS auditoria_id,b.usuario_id AS actor_id,av.id AS avance_id,av.responsable_usuario_id,
     CASE WHEN b.accion IN ('ENVIAR_AVANCE','CORREGIR_AVANCE_VALIDADO') THEN 'AVANCE_ENVIADO'
          WHEN b.accion IN ('VALIDAR_AVANCE','AUTOVALIDAR_AVANCE') THEN 'AVANCE_VALIDADO'
          ELSE 'AVANCE_DEVUELTO' END AS tipo
   FROM bitacora_auditoria b JOIN avances_proyecto av ON av.id=b.entidad_id
   JOIN proyectos pr ON pr.id=av.proyecto_id JOIN comunidades c ON c.id=pr.comunidad_id
   JOIN usuarios actor ON actor.id=b.usuario_id AND actor.organizacion_id=c.organizacion_id AND actor.activo
   WHERE b.id=$2::uuid AND c.organizacion_id=$1::uuid AND b.nombre_entidad='avances_proyecto'
     AND b.accion IN ('ENVIAR_AVANCE','CORREGIR_AVANCE_VALIDADO','VALIDAR_AVANCE','AUTOVALIDAR_AVANCE','DEVOLVER_AVANCE','AUTODEVOLVER_AVANCE')
 ), destinatarios AS (
   SELECT u.id,u.organizacion_id,e.tipo,e.avance_id,e.auditoria_id
   FROM evento e CROSS JOIN usuarios u JOIN organizaciones o ON o.id=u.organizacion_id AND o.activo
   WHERE u.organizacion_id=$1::uuid AND u.activo AND u.id<>e.actor_id
     AND (e.tipo='AVANCE_ENVIADO' OR u.id=e.responsable_usuario_id)
     AND (e.tipo<>'AVANCE_ENVIADO' OR u.id IS DISTINCT FROM e.responsable_usuario_id OR EXISTS (
       SELECT 1 FROM usuarios_roles ur JOIN roles r ON r.id=ur.rol_id AND r.activo
       WHERE ur.usuario_id=u.id AND r.nombre IN ('ADMINISTRADOR','COORDINADOR')))
     AND NOT EXISTS (SELECT 1 FROM usuarios_roles ur JOIN roles r ON r.id=ur.rol_id AND r.activo
       WHERE ur.usuario_id=u.id AND r.nombre IN ('DONANTE','CONSULTA'))
     AND (CASE WHEN e.tipo='AVANCE_ENVIADO' THEN 2 ELSE 1 END)=(
       SELECT COUNT(DISTINCT p.codigo) FROM usuarios_roles ur
       JOIN roles r ON r.id=ur.rol_id AND r.activo JOIN roles_permisos rp ON rp.rol_id=r.id
       JOIN permisos p ON p.id=rp.permiso_id
       WHERE ur.usuario_id=u.id AND (p.codigo='proyectos.ver' OR (e.tipo='AVANCE_ENVIADO' AND p.codigo='actividades.avance.revisar'))
         AND NOT EXISTS (SELECT 1 FROM organizaciones_roles_permisos_restringidos b WHERE b.organizacion_id=u.organizacion_id AND b.rol_id=r.id AND b.permiso_id=p.id)
         AND NOT EXISTS (SELECT 1 FROM usuarios_permisos_restringidos b WHERE b.organizacion_id=u.organizacion_id AND b.usuario_id=u.id AND b.permiso_id=p.id))
 )
 INSERT INTO notificaciones_internas(organizacion_id,usuario_id,tipo,titulo,mensaje,referencia_id,clave_idempotencia)
 SELECT organizacion_id,id,tipo,
   CASE tipo WHEN 'AVANCE_ENVIADO' THEN 'Avance pendiente de revisión' WHEN 'AVANCE_VALIDADO' THEN 'Avance validado' ELSE 'Avance devuelto' END,
   CASE tipo WHEN 'AVANCE_ENVIADO' THEN 'Hay un avance pendiente de revisión. Consulta el módulo de Proyectos.'
             WHEN 'AVANCE_VALIDADO' THEN 'Tu avance fue validado. Consulta el módulo de Proyectos.'
             ELSE 'Tu avance fue devuelto para corrección. Consulta el módulo de Proyectos.' END,
   avance_id,'AVANCE:'||auditoria_id::text
 FROM destinatarios
 ON CONFLICT(organizacion_id,usuario_id,clave_idempotencia) DO NOTHING`,[org,auditoriaId]);
 return rowCount??0;
}


// Requisitos del portal administrativo: acceso vigente al módulo de Proyectos.
const accesoProyectos = `u.activo AND o.activo
 AND NOT EXISTS (SELECT 1 FROM usuarios_roles ur JOIN roles r ON r.id=ur.rol_id AND r.activo
   WHERE ur.usuario_id=u.id AND r.nombre IN ('DONANTE','CONSULTA'))
 AND EXISTS (SELECT 1 FROM usuarios_roles ur JOIN roles r ON r.id=ur.rol_id AND r.activo
   JOIN roles_permisos rp ON rp.rol_id=r.id JOIN permisos p ON p.id=rp.permiso_id
   WHERE ur.usuario_id=u.id AND p.codigo='proyectos.ver'
   AND NOT EXISTS (SELECT 1 FROM organizaciones_roles_permisos_restringidos b WHERE b.organizacion_id=u.organizacion_id AND b.rol_id=r.id AND b.permiso_id=p.id)
   AND NOT EXISTS (SELECT 1 FROM usuarios_permisos_restringidos b WHERE b.organizacion_id=u.organizacion_id AND b.usuario_id=u.id AND b.permiso_id=p.id))`;

const tiposProyecto = new Set([
 'ACTIVIDAD_ASIGNADA', 'ACTIVIDAD_POR_VENCER', 'ACTIVIDAD_VENCIDA',
 'AVANCE_ENVIADO', 'AVANCE_VALIDADO', 'AVANCE_DEVUELTO', 'PROYECTO_FINALIZADO',
]);

// Resuelve también los avisos históricos, sin guardar nombres ni enlaces en el mensaje.
// Una sola consulta para la página de la bandeja, con los permisos actuales del destinatario.
async function destinosProyectos(db: DB, org: string, usuario: string, ids: string[]) {
 const destinos = new Map<string, {
   proyectoId: string; proyecto: string; comunidad: string;
   actividadId: string | null; actividad: string | null;
 }>();
 if (!ids.length) return destinos;
 const {rows} = await db.query(`SELECT n.id, p.id AS "proyectoId", p.nombre AS proyecto,
     c.nombre AS comunidad, a.id AS "actividadId", a.nombre AS actividad
   FROM notificaciones_internas n
   JOIN usuarios u ON u.id=n.usuario_id AND u.organizacion_id=n.organizacion_id
   JOIN organizaciones o ON o.id=u.organizacion_id
   LEFT JOIN avances_proyecto av ON n.tipo IN ('AVANCE_ENVIADO','AVANCE_VALIDADO','AVANCE_DEVUELTO')
     AND av.id=n.referencia_id
   LEFT JOIN actividades_programadas a ON a.id=CASE
     WHEN n.tipo IN ('ACTIVIDAD_ASIGNADA','ACTIVIDAD_POR_VENCER','ACTIVIDAD_VENCIDA') THEN n.referencia_id
     ELSE av.actividad_id END
   JOIN proyectos p ON p.id=CASE WHEN n.tipo='PROYECTO_FINALIZADO' THEN n.referencia_id
     ELSE a.proyecto_id END
   JOIN comunidades c ON c.id=p.comunidad_id AND c.organizacion_id=n.organizacion_id
   WHERE n.organizacion_id=$1 AND n.usuario_id=$2 AND n.id=ANY($3::uuid[])
     AND (av.id IS NULL OR av.proyecto_id=p.id)
     AND (av.id IS NOT NULL OR n.tipo='PROYECTO_FINALIZADO' OR a.responsable_asignado_usuario_id=u.id)
     AND ${accesoProyectos}`, [org, usuario, ids]);
 for (const {id, proyectoId, proyecto, comunidad, actividadId, actividad} of rows) {
   destinos.set(id, {proyectoId, proyecto, comunidad, actividadId, actividad});
 }
 return destinos;
}

/** Eventos transaccionales: una notificación por auditoría y usuario. */
export async function registrarEventoProyecto(db:DB,org:string,auditoriaId:string){
 const {rowCount}=await db.query(`WITH evento AS (
   SELECT b.id,b.usuario_id AS actor_id,b.entidad_id AS referencia_id,p.id AS proyecto_id,
     'ACTIVIDAD_ASIGNADA'::text AS tipo,a.responsable_asignado_usuario_id AS responsable
   FROM bitacora_auditoria b JOIN actividades_programadas a ON a.id=b.entidad_id
   JOIN proyectos p ON p.id=a.proyecto_id JOIN comunidades c ON c.id=p.comunidad_id
   WHERE b.id=$2::uuid AND c.organizacion_id=$1::uuid AND b.accion='ASIGNAR_ACTIVIDAD'
     AND b.nombre_entidad='actividades_programadas'
     AND a.estado IN ('PLANIFICADA','EN_PROCESO') AND p.estado NOT IN ('FINALIZADO','CANCELADO')
     AND a.responsable_asignado_usuario_id=(b.valores_nuevos->>'responsable_usuario_id')::uuid
   UNION ALL
   SELECT b.id,b.usuario_id,b.entidad_id,p.id,'PROYECTO_FINALIZADO'::text,NULL::uuid
   FROM bitacora_auditoria b JOIN proyectos p ON p.id=b.entidad_id
   JOIN comunidades c ON c.id=p.comunidad_id
   WHERE b.id=$2::uuid AND c.organizacion_id=$1::uuid AND b.accion='FINALIZAR_PROYECTO'
     AND b.nombre_entidad='proyectos' AND p.estado='FINALIZADO'
 )
 INSERT INTO notificaciones_internas(organizacion_id,usuario_id,tipo,titulo,mensaje,referencia_id,clave_idempotencia)
 SELECT u.organizacion_id,u.id,e.tipo,
   CASE e.tipo WHEN 'ACTIVIDAD_ASIGNADA' THEN 'Nueva actividad asignada' ELSE 'Proyecto finalizado' END,
   CASE e.tipo WHEN 'ACTIVIDAD_ASIGNADA' THEN 'Se te asignó una actividad. Consulta el módulo de Proyectos.'
     ELSE 'Ha finalizado un proyecto en el que participaste. Consulta el módulo de Proyectos.' END,
   e.referencia_id,'PROYECTO_EVENTO:'||e.id::text
 FROM evento e CROSS JOIN usuarios u JOIN organizaciones o ON o.id=u.organizacion_id
 JOIN usuarios actor ON actor.id=e.actor_id AND actor.organizacion_id=u.organizacion_id AND actor.activo
 WHERE u.organizacion_id=$1::uuid AND u.id<>e.actor_id AND ${accesoProyectos}
 AND ((e.tipo='ACTIVIDAD_ASIGNADA' AND u.id=e.responsable) OR (e.tipo='PROYECTO_FINALIZADO' AND (
   EXISTS (SELECT 1 FROM actividades_programadas a WHERE a.proyecto_id=e.proyecto_id AND a.responsable_asignado_usuario_id=u.id AND a.estado<>'CANCELADA')
   OR EXISTS (SELECT 1 FROM avances_proyecto av WHERE av.proyecto_id=e.proyecto_id AND av.responsable_usuario_id=u.id AND av.estado_revision='VALIDADO'))))
 ON CONFLICT(organizacion_id,usuario_id,clave_idempotencia) DO NOTHING`,[org,auditoriaId]);
 return rowCount??0;
}

/** Un aviso por fase, fecha límite y responsable. Usa fecha civil de Honduras. */
export async function registrarVencimientosActividades(db:DB,fecha?:string){
 const {rowCount}=await db.query(`WITH reloj AS (
   SELECT COALESCE($1::date,(NOW() AT TIME ZONE 'America/Tegucigalpa')::date) AS hoy
 ), candidatas AS (
   SELECT a.id,a.fecha_fin,u.organizacion_id,u.id AS usuario_id,
     CASE WHEN a.fecha_fin<r.hoy THEN 'ACTIVIDAD_VENCIDA' ELSE 'ACTIVIDAD_POR_VENCER' END AS tipo
   FROM actividades_programadas a JOIN proyectos pr ON pr.id=a.proyecto_id
   JOIN comunidades c ON c.id=pr.comunidad_id
   JOIN usuarios u ON u.id=a.responsable_asignado_usuario_id AND u.organizacion_id=c.organizacion_id
   JOIN organizaciones o ON o.id=u.organizacion_id CROSS JOIN reloj r
   WHERE a.estado IN ('PLANIFICADA','EN_PROCESO') AND pr.estado IN ('PLANIFICADO','EN_EJECUCION')
     AND a.fecha_fin<=r.hoy+3 AND ${accesoProyectos}
 )
 INSERT INTO notificaciones_internas(organizacion_id,usuario_id,tipo,titulo,mensaje,referencia_id,clave_idempotencia)
 SELECT organizacion_id,usuario_id,tipo,
   CASE tipo WHEN 'ACTIVIDAD_VENCIDA' THEN 'Actividad vencida' ELSE 'Actividad próxima a vencer' END,
   CASE tipo WHEN 'ACTIVIDAD_VENCIDA' THEN 'Una actividad asignada superó su fecha límite. Consulta Proyectos.'
     ELSE 'Una actividad asignada vence en tres días o menos. Consulta Proyectos.' END,
   id,tipo||':'||id::text||':'||fecha_fin::text
 FROM candidatas
 ON CONFLICT(organizacion_id,usuario_id,clave_idempotencia) DO NOTHING`,[fecha??null]);
 return rowCount??0;
}

export async function indicadoresInternos(db:DB,org:string,usuario:string,dias:7|30|90){
 const {rows}=await db.query<{categoria:string;total:number;leidas:number}>(`SELECT CASE
 WHEN tipo IN ('PAGO_SOLICITADO','PAGO_APROBADO','PAGO_RECHAZADO') THEN 'pagos'
 WHEN tipo IN ('ACTIVIDAD_POR_VENCER','ACTIVIDAD_VENCIDA') THEN 'vencimientos'
 WHEN tipo IN ('ACTIVIDAD_ASIGNADA','AVANCE_ENVIADO','AVANCE_VALIDADO','AVANCE_DEVUELTO') THEN 'actividades'
 WHEN tipo='PROYECTO_FINALIZADO' THEN 'proyectos' ELSE 'otros' END AS categoria,
 COUNT(*)::int AS total,COUNT(leido_en)::int AS leidas
 FROM notificaciones_internas
 WHERE organizacion_id=$1 AND usuario_id=$2 AND creado_en>=NOW()-($3::int*INTERVAL '24 hours') AND creado_en<=NOW()
 GROUP BY 1`,[org,usuario,dias]);
 const categorias={proyectos:0,actividades:0,pagos:0,vencimientos:0,otros:0};
 let total=0,leidas=0;
 for(const fila of rows){
  if(Object.prototype.hasOwnProperty.call(categorias,fila.categoria))categorias[fila.categoria as keyof typeof categorias]=fila.total;
  total+=fila.total;leidas+=fila.leidas;
 }
 return {dias,total,leidas,pendientes:total-leidas,categorias};
}

export async function historialInterno(db:DB,org:string,usuario:string,accesoPagos:AccesoSolicitudes,f:{pagina:number;categoria:string;estado:string;dias:number;busqueda:string}){
 const {rows}=await db.query(`SELECT id,tipo,titulo,mensaje,referencia_id AS "referenciaId",creado_en AS "creadoEn",leido_en AS "leidoEn"
 FROM notificaciones_internas WHERE organizacion_id=$1 AND usuario_id=$2
 AND ($3::text='' OR (CASE
 WHEN tipo IN ('PAGO_SOLICITADO','PAGO_APROBADO','PAGO_RECHAZADO') THEN 'pagos'
 WHEN tipo IN ('ACTIVIDAD_POR_VENCER','ACTIVIDAD_VENCIDA') THEN 'vencimientos'
 WHEN tipo IN ('ACTIVIDAD_ASIGNADA','AVANCE_ENVIADO','AVANCE_VALIDADO','AVANCE_DEVUELTO') THEN 'actividades'
 WHEN tipo='PROYECTO_FINALIZADO' THEN 'proyectos' ELSE 'otros' END)=$3)
 AND ($4::text='' OR ($4='leidas' AND leido_en IS NOT NULL) OR ($4='pendientes' AND leido_en IS NULL))
 AND ($5::int=0 OR creado_en>=NOW()-($5::int*INTERVAL '24 hours'))
 AND ($6::text='' OR strpos(lower(titulo||' '||mensaje),lower($6))>0)
 ORDER BY creado_en DESC,id DESC LIMIT 21 OFFSET $7`,[org,usuario,f.categoria,f.estado,f.dias,f.busqueda,(f.pagina-1)*20]);
 return {notificaciones:await resolverDestinos(db,org,usuario,rows.slice(0,20),accesoPagos),pagina:f.pagina,hayMas:rows.length>20};
}
