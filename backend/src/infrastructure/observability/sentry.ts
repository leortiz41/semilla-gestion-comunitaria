import 'dotenv/config';
import * as Sentry from '@sentry/node';

export function observabilidadHabilitada(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.SENTRY_ENABLED === 'true' && Boolean(env.SENTRY_DSN?.trim());
}

const ambiente = process.env.SENTRY_ENVIRONMENT === 'production' ? 'production' : 'development';

type EventoSeguro = {
  message: string;
  level: 'error';
  fingerprint: string[];
  tags: { componente: string; tipo: string };
};

export function eventoErrorHTTP(status: number): EventoSeguro | null {
  if (status !== 500) return null;
  return {
    message: 'Error interno HTTP del backend de Semilla',
    level: 'error',
    fingerprint: ['semilla-backend-http-500'],
    tags: { componente: 'backend', tipo: 'http_500' },
  };
}

if (observabilidadHabilitada()) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: ambiente,
    defaultIntegrations: false,
    tracesSampleRate: 0,
    beforeSend(event) {
      // Lista cerrada: descartar todo contexto automático y cualquier otro evento.
      if (event.tags?.componente !== 'backend' || event.tags?.tipo !== 'http_500') return null;
      return {
        type: undefined,
        event_id: event.event_id,
        timestamp: event.timestamp,
        environment: ambiente,
        platform: 'node',
        ...eventoErrorHTTP(500)!,
      };
    },
  });
}

export function registrarErrorHTTP(status: number): void {
  const evento = eventoErrorHTTP(status);
  if (!evento || !observabilidadHabilitada()) return;
  try {
    Sentry.captureEvent(evento);
  } catch {
    // La telemetría no debe cambiar la respuesta de la API.
    console.warn('No fue posible registrar el incidente de observabilidad.');
  }
}
