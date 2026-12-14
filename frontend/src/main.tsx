import './infraestructura/observabilidad/sentry';
import { ErrorBoundary } from './componentes/estructura/ErrorBoundary';
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles.css';
import './estilos/inicio/pantallaBienvenida.css';
import './estilos/tipografia.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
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
