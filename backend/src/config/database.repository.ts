import type { Pool } from 'pg';

type Conexion = Pick<Pool, 'query'>;

export async function verificarDisponibilidad(db: Conexion) {
  await db.query('SELECT 1');
}

export function consultarInformacionServidor(db: Conexion) {
  return db.query<{ database_name: string; current_time: Date }>(
    'SELECT current_database() AS database_name, NOW() AS current_time',
  );
}
