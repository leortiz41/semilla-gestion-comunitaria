import { Router } from 'express';
import type { DatabaseHealthStatus } from '../../config/database.js';

type DatabaseHealth = { status: DatabaseHealthStatus; latencyMs?: number };
type CheckDatabase = () => Promise<DatabaseHealth>;

// La dependencia se recibe desde server.ts; las pruebas no necesitan una base real.
export function crearHealthRouter(checkDatabase: CheckDatabase) {
  const router = Router();

  router.get('/api/health', async (_req, res) => {
    res.set('Cache-Control', 'no-store');
    let database: DatabaseHealth;
    try {
      const resultado = await checkDatabase();
      database = { status: resultado.status };
      if (typeof resultado.latencyMs === 'number') database.latencyMs = resultado.latencyMs;
    } catch {
      database = { status: 'error' };
    }

    const disponible = database.status === 'connected';
    res.status(disponible ? 200 : 503).json({
      status: disponible ? 'ok' : 'degraded',
      app: 'Semilla',
      environment: process.env.NODE_ENV ?? 'development',
      database,
      timestamp: new Date().toISOString(),
    });
  });

  return router;
}
