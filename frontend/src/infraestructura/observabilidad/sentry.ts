import * as Sentry from '@sentry/react';

const ambiente = import.meta.env.VITE_SENTRY_ENVIRONMENT === 'production' ? 'production' : 'development';
const dsn = import.meta.env.VITE_SENTRY_DSN?.trim();
const habilitado = import.meta.env.VITE_SENTRY_ENABLED === 'true' && Boolean(dsn);

function eventoSeguro(tipo: 'render' | 'prueba') {
  return {
    message: tipo === 'prueba' ? 'Prueba de observabilidad del frontend de Semilla' : 'Error de renderizado del frontend de Semilla',
    level: 'error' as const,
    fingerprint: ['semilla-frontend', tipo],
    tags: { componente: 'frontend', tipo },
  };
}

if (habilitado) {
  try {
    Sentry.init({
      dsn,
      environment: ambiente,
      defaultIntegrations: false,
      sendDefaultPii: false,
      tracesSampleRate: 0,
      beforeSend(event) {
        const tipo = event.tags?.tipo;
        if (event.tags?.componente !== 'frontend' || (tipo !== 'render' && tipo !== 'prueba')) return null;
        return {
          type: undefined,
          event_id: event.event_id,
          timestamp: event.timestamp,
          environment: ambiente,
          platform: 'javascript',
          ...eventoSeguro(tipo),
        };
      },
    });
  } catch {
    console.warn('No fue posible inicializar la observabilidad de Semilla.');
  }
}

export function registrarErrorRender(): void {
  if (!habilitado) return;
  try { Sentry.captureEvent(eventoSeguro('render')); }
  catch { console.warn('No fue posible registrar el incidente de observabilidad.'); }
}

// Solo disponible en el servidor de desarrollo; no se expone un botón ni una ruta pública.
if (import.meta.env.DEV && habilitado) {
  Object.defineProperty(window, 'semillaPruebaSentry', {
    configurable: true,
    value: async () => {
      Sentry.captureEvent(eventoSeguro('prueba'));
      return Sentry.flush(10000);
    },
  });
}
