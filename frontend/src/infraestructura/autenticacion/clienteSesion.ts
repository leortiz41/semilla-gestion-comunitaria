import { crearClienteSesion } from './sesion';

const API = new URL(import.meta.env.VITE_API_URL || 'http://localhost:3000/api', window.location.origin).href.replace(/\/$/, '');

// La cookie rota en cada renovación. Web Locks evita solicitudes simultáneas
// entre pestañas de SEMILLA; la cola interna también funciona sin Web Locks.
export const clienteSesion = crearClienteSesion(
  API,
  (...args) => fetch(...args),
  operacion => typeof navigator !== 'undefined' && navigator.locks
    ? navigator.locks.request('semilla-auth:' + API, operacion)
    : operacion(),
);
export const fetchConSesion = clienteSesion.pedir;
