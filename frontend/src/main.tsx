import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles.css';
import './estilos/inicio/pantallaBienvenida.css';
import './estilos/tipografia.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

if (import.meta.env.PROD && 'serviceWorker' in navigator && window.isSecureContext) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      console.warn('No fue posible habilitar la pantalla sin conexión de Semilla.');
    });
  }, { once: true });
}
