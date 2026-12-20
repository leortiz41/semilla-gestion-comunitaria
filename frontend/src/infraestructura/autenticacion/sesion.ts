import type { SesionResponse } from '../../lib/api';

const mensajeSesion = 'No fue posible renovar tu sesión. Conserva esta pantalla y vuelve a intentar. Si la sesión terminó, deberás iniciar sesión nuevamente.';
type Exclusivo = <T>(operacion: () => Promise<T>) => Promise<T>;

// La referencia que reciben las pantallas permanece estable; el JWT vigente
// vive únicamente en memoria y se sustituye al renovar la cookie.
export function crearClienteSesion(
  api: string,
  transporte: typeof fetch,
  exclusivo: Exclusivo = operacion => operacion(),
) {
  const base = new URL(api);
  const prefijo = base.pathname.replace(/\/$/, '') + '/';
  let actual: SesionResponse | null = null;
  let referencia: string | null = null;
  let generacion = 0;
  let permitirRestauracion = true;
  let pendiente: Promise<SesionResponse> | null = null;
  let cola: Promise<unknown> = Promise.resolve();

  function serializar<T>(operacion: () => Promise<T>): Promise<T> {
    const siguiente = cola.then(() => exclusivo(operacion));
    cola = siguiente.catch(() => {});
    return siguiente;
  }

  function invalidar() {
    generacion++;
    permitirRestauracion = false;
    actual = null;
    referencia = null;
    pendiente = null;
  }

  function establecer(sesion: SesionResponse) {
    actual = sesion;
    referencia = sesion.accessToken;
    return sesion;
  }

  function iniciar(operacion: () => Promise<SesionResponse>) {
    invalidar();
    const version = generacion;
    return serializar(async () => {
      if (version !== generacion) throw Error(mensajeSesion);
      const sesion = await operacion();
      if (version !== generacion) throw Error(mensajeSesion);
      return establecer(sesion);
    });
  }

  function cerrar(operacion: () => Promise<void>) {
    invalidar();
    return serializar(operacion);
  }

  function renovar(): Promise<SesionResponse> {
    if (pendiente) return pendiente;
    if (!actual && !permitirRestauracion) return Promise.reject(Error(mensajeSesion));
    const version = generacion;
    const anterior = actual;
    const promesa = serializar(async () => {
      if (version !== generacion) throw Error(mensajeSesion);
      const respuesta = await transporte(api + '/auth/refresh', {
        method: 'POST', credentials: 'include', cache: 'no-store', redirect: 'error',
      }).catch(() => { throw Error(mensajeSesion); });
      if (!respuesta.ok) throw Error(mensajeSesion);
      const sesion = await respuesta.json() as SesionResponse;
      if (version !== generacion) throw Error(mensajeSesion);
      if (!sesion.accessToken || !sesion.usuario?.id || !sesion.usuario?.organizacion?.id) {
        throw Error(mensajeSesion);
      }
      if (anterior && (sesion.usuario.id !== anterior.usuario.id ||
          sesion.usuario.organizacion.id !== anterior.usuario.organizacion.id ||
          (!anterior.usuario.debeCambiarContrasena && sesion.usuario.debeCambiarContrasena))) {
        invalidar();
        throw Error('La identidad o autorización de la sesión cambió. No se reenviaron tus datos. Inicia sesión nuevamente.');
      }
      if (!referencia) return establecer(sesion);
      actual = sesion;
      return { ...sesion, accessToken: referencia };
    });
    pendiente = promesa;
    const limpiar = () => { if (pendiente === promesa) pendiente = null; };
    void promesa.then(limpiar, limpiar);
    return promesa;
  }

  async function pedir(url: string, init: RequestInit = {}): Promise<Response> {
    const headers = new Headers(init.headers);
    const autorizacion = headers.get('Authorization');
    if (!autorizacion) return transporte(url, init);
    const destino = new URL(url, base);
    if (destino.origin !== base.origin || !destino.pathname.startsWith(prefijo)) {
      throw Error('No se permite enviar la sesión a un destino externo.');
    }
    if (!actual || autorizacion !== 'Bearer ' + referencia) throw Error(mensajeSesion);
    const version = generacion;
    const token = actual.accessToken;
    const enviar = (vigente: string) => {
      init.signal?.throwIfAborted();
      const h = new Headers(headers);
      h.set('Authorization', 'Bearer ' + vigente);
      return transporte(url, { ...init, headers: h, redirect: 'error' });
    };
    const respuesta = await enviar(token);
    // Únicamente el rechazo del middleware anterior a los controladores
    // permite repetir una escritura sin duplicarla. No repetir 403, fallos
    // de red, respuestas de negocio ni cuerpos de tipo stream.
    if (respuesta.status !== 401 || init.body instanceof ReadableStream) return respuesta;
    const detalle = await respuesta.clone().json().catch(() => null);
    if (detalle?.message !== 'Token inválido o expirado.') return respuesta;
    if (version !== generacion || !actual) throw Error(mensajeSesion);
    init.signal?.throwIfAborted();
    if (actual.accessToken === token) await renovar();
    if (version !== generacion || !actual) throw Error(mensajeSesion);
    return enviar(actual.accessToken);
  }

  return { iniciar, cerrar, renovar, invalidar, pedir };
}
