import type {Pool} from 'pg';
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
export async function bandejaInterna(db:DB,org:string,usuario:string){
 const [lista,total]=await Promise.all([
 db.query(`SELECT id,tipo,titulo,mensaje,referencia_id AS "referenciaId",creado_en AS "creadoEn",leido_en AS "leidoEn"
 FROM notificaciones_internas WHERE organizacion_id=$1 AND usuario_id=$2 ORDER BY creado_en DESC,id DESC LIMIT 30`,[org,usuario]),
 db.query<{cantidad:number}>(`SELECT COUNT(*)::int AS cantidad FROM notificaciones_internas WHERE organizacion_id=$1 AND usuario_id=$2 AND leido_en IS NULL`,[org,usuario])
 ]);
 return {notificaciones:lista.rows,noLeidas:total.rows[0]?.cantidad??0};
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
