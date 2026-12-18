import type { Pool } from 'pg';

export type FilaFinanciera = {
  proyectoId: string; proyecto: string; comunidad: string; moneda: string;
  presupuesto: string; comprometido: string; reservado: string; confirmado: string;
};

// Agregar pagos por solicitud antes de sumar solicitudes evita multiplicar compromisos.
export async function consultarFinanzasPorProyecto(pool: Pick<Pool,'query'>, organizacionId: string): Promise<FilaFinanciera[]> {
  const { rows } = await pool.query<FilaFinanciera>(`
    WITH proyectos_tenant AS (
      SELECT p.id,p.nombre,p.presupuesto_asignado,c.nombre AS comunidad,o.moneda
      FROM proyectos p JOIN comunidades c ON c.id=p.comunidad_id
      JOIN organizaciones o ON o.id=c.organizacion_id
      WHERE c.organizacion_id=$1
    ), solicitudes_tenant AS (
      SELECT s.id,s.proyecto_id,s.estado,s.valor_solicitado
      FROM solicitudes_pago s JOIN proyectos_tenant p ON p.id=s.proyecto_id
    ), pagos_por_solicitud AS (
      SELECT pa.solicitud_pago_id,
        SUM(pa.monto) FILTER (WHERE pa.estado_pago<>'ANULADO') AS reservado,
        SUM(pa.monto) FILTER (WHERE pa.estado_pago='CONFIRMADO') AS confirmado
      FROM pagos pa JOIN solicitudes_tenant s ON s.id=pa.solicitud_pago_id
      GROUP BY pa.solicitud_pago_id
    ), totales AS (
      SELECT s.proyecto_id,
        SUM(s.valor_solicitado) FILTER (WHERE s.estado IN ('APROBADA','PAGADA')) AS comprometido,
        SUM(pa.reservado) AS reservado,SUM(pa.confirmado) AS confirmado
      FROM solicitudes_tenant s LEFT JOIN pagos_por_solicitud pa ON pa.solicitud_pago_id=s.id
      GROUP BY s.proyecto_id
    )
    SELECT p.id AS "proyectoId",p.nombre AS proyecto,p.comunidad,p.moneda,
      p.presupuesto_asignado::text AS presupuesto,
      COALESCE(t.comprometido,0)::text AS comprometido,
      COALESCE(t.reservado,0)::text AS reservado,
      COALESCE(t.confirmado,0)::text AS confirmado
    FROM proyectos_tenant p LEFT JOIN totales t ON t.proyecto_id=p.id
    ORDER BY p.nombre,p.id`, [organizacionId]);
  return rows;
}
