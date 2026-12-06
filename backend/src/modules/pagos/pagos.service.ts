import type { Pool } from 'pg';
import { consultarResumenPagos } from './pagos.repository.js';

export function obtenerResumenFinanciero(pool: Pick<Pool, 'query'>, organizacionId: string) {
  return consultarResumenPagos(pool, organizacionId);
}
