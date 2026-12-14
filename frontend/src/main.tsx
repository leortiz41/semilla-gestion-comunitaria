import './infraestructura/observabilidad/sentry';
import { ErrorBoundary } from './componentes/estructura/ErrorBoundary';
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import '@fontsource-variable/manrope';
import '@fontsource-variable/source-sans-3';
import './styles.css';
import './estilos/inicio/pantallaBienvenida.css';
import './estilos/tipografia.css';

// Prueba de recuperación opt-in, exclusivamente en desarrollo.
function AplicacionConPrueba() {
  if (import.meta.env.DEV && new URLSearchParams(window.location.search).get('pruebaErrorBoundary') === '1') {
    throw new Error('Prueba sintética de recuperación de Semilla');
  }
  return <App />;
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <AplicacionConPrueba />
    </ErrorBoundary>
  </React.StrictMode>,
);

if (import.meta.env.PROD && 'serviceWorker' in navigator && window.isSecureContext) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      console.warn('No fue posible habilitar la pantalla sin conexión de Semilla.');
    });
  }, { once: true });
}
