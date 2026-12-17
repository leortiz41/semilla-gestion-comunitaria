import type { Pool } from 'pg';

type Consultable = Pick<Pool, 'query'>;

// El listado y el acceso directo comparten los mismos datos y filtros de organización.
const consultaSolicitudes = `SELECT sp.id,sp.proyecto_id AS "proyectoId",p.nombre AS proyecto,
         sp.fecha_solicitud::text AS fecha,sp.concepto,sp.valor_solicitado::float8 AS monto,
         sp.anticipo::float8 AS anticipo,sp.estado,
         p.presupuesto_asignado::float8 AS presupuesto,
         COALESCE((SELECT SUM(x.valor_solicitado) FROM solicitudes_pago x WHERE x.proyecto_id=p.id AND x.estado IN ('APROBADA','PAGADA')),0)::float8 AS comprometido,
         COALESCE((SELECT SUM(x.monto) FROM pagos x WHERE x.solicitud_pago_id=sp.id AND x.estado_pago<>'ANULADO'),0)::float8 AS reservado,
         COALESCE((SELECT SUM(x.monto) FROM pagos x WHERE x.solicitud_pago_id=sp.id AND x.estado_pago='CONFIRMADO'),0)::float8 AS confirmado,
         sp.solicitado_por_usuario_id AS "solicitanteId",
         sp.revisado_por_usuario_id AS "revisorId",
         solicitante.email AS solicitante,
         NULLIF(BTRIM(perfil.nombre_visible),'') AS "solicitanteNombre",
         revisor.email AS revisor,
         sp.revisado_en AS "revisadoEn",sp.motivo_revision AS "motivoRevision",
         prov.nombre_comercial AS proveedor,
         COALESCE(per.primer_nombre||' '||per.primer_apellido,'') AS contratado
       FROM solicitudes_pago sp
       JOIN proyectos p ON p.id=sp.proyecto_id
       JOIN comunidades c ON c.id=p.comunidad_id AND c.organizacion_id=$1
       LEFT JOIN usuarios solicitante ON solicitante.id=sp.solicitado_por_usuario_id
         AND solicitante.organizacion_id=$1
       LEFT JOIN perfiles_usuarios perfil ON perfil.usuario_id=solicitante.id
         AND perfil.organizacion_id=c.organizacion_id
       LEFT JOIN usuarios revisor ON revisor.id=sp.revisado_por_usuario_id
         AND revisor.organizacion_id=$1
       LEFT JOIN proveedores prov ON prov.id=sp.proveedor_id AND prov.organizacion_id=$1
       LEFT JOIN personal_contratado pc ON pc.id=sp.personal_contratado_id AND pc.proyecto_id=p.id
       LEFT JOIN personas per ON per.id=pc.persona_id
       WHERE (sp.proveedor_id IS NULL OR prov.id IS NOT NULL)
         AND (sp.personal_contratado_id IS NULL OR pc.id IS NOT NULL)`;

export async function consultarSolicitudPorId(pool: Consultable, organizacionId: string, id: string, autorId: string | null) {
  const {rows} = await pool.query(`${consultaSolicitudes}
    AND sp.id=$2 AND ($3::uuid IS NULL OR sp.solicitado_por_usuario_id=$3)`, [organizacionId,id,autorId]);
  return rows[0] ?? null;
}

export async function consultarResumenPagos(pool: Consultable, organizacionId: string) {
  const [solicitudes,pagos,contratos]=await Promise.all([
    pool.query(`${consultaSolicitudes} ORDER BY sp.fecha_solicitud DESC,sp.id DESC LIMIT 250`,[organizacionId]),
    pool.query(
      `SELECT pa.id,pa.solicitud_pago_id AS "solicitudId",pa.monto::float8 AS monto,
         pa.fecha_pago::text AS fecha,pa.estado_pago AS estado,pa.metodo_pago AS metodo,
         pa.referencia,pa.fecha_entrega::text AS "fechaEntrega",pa.receptor_entrega AS receptor,pa.autoconfirmado,p.nombre AS proyecto
       FROM pagos pa JOIN solicitudes_pago sp ON sp.id=pa.solicitud_pago_id
       JOIN proyectos p ON p.id=sp.proyecto_id
       JOIN comunidades c ON c.id=p.comunidad_id AND c.organizacion_id=$1
       ORDER BY pa.fecha_pago DESC,pa.id DESC LIMIT 250`,[organizacionId]),
    pool.query(
      `SELECT pc.id,p.nombre AS proyecto,pc.cargo,pc.tipo_contrato AS tipo,
         pc.valor_contrato::float8 AS valor,pc.estado,
         per.primer_nombre||' '||per.primer_apellido AS persona
       FROM personal_contratado pc JOIN proyectos p ON p.id=pc.proyecto_id
       JOIN comunidades c ON c.id=p.comunidad_id AND c.organizacion_id=$1
       JOIN personas per ON per.id=pc.persona_id
       ORDER BY pc.creado_en DESC,pc.id DESC LIMIT 250`,[organizacionId]),
  ]);
  return {solicitudes:solicitudes.rows,pagos:pagos.rows,contratos:contratos.rows};
}
