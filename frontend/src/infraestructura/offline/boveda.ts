/** La clave de acceso offline no es una credencial de SEMILLA y nunca se persiste. */
export interface ActividadOffline {
  id: string;
  nombre: string;
  metaCantidad: number | null;
  unidadMedida: string | null;
}
export interface DatosBorrador {
  porcentajeAvance: number | null;
  cantidadReportada: number | null;
  fecha: string;
  descripcion: string;
  observaciones: string | null;
  claveIdempotencia: string;
}
export interface BorradorOffline {
  actividadId: string;
  datos: DatosBorrador;
  estado: 'PENDIENTE' | 'REVISAR' | 'SINCRONIZADO' | 'REVISADO';
  servidorId?: string;
}
export interface TrabajoOffline {
  usuarioId: string;
  organizacionId: string;
  proyectoId: string;
  proyecto: string;
  actividades: ActividadOffline[];
  venceEn: number;
  borradores: BorradorOffline[];
}
export interface Cifrado {
  salt: Uint8Array<ArrayBuffer>;
  iv: Uint8Array<ArrayBuffer>;
  contenido: ArrayBuffer;
}
export interface RegistroBoveda extends Cifrado {
  revision: number;
  habilitado: boolean;
}
const TEXTO = new TextEncoder();
const AAD = TEXTO.encode('semilla-trabajo-offline-v1');
export const VIGENCIA_OFFLINE_MS = 24 * 60 * 60 * 1000;

export async function derivarClave(frase: string, salt: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey('raw', TEXTO.encode(frase), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 600_000, hash: 'SHA-256' }, material,
    { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export async function cifrarTrabajo(trabajo: TrabajoOffline, clave: CryptoKey, salt: Uint8Array<ArrayBuffer>): Promise<Cifrado> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const contenido = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: AAD }, clave, TEXTO.encode(JSON.stringify(trabajo)));
  return { salt, iv, contenido };
}
export async function descifrarTrabajo(registro: Cifrado, clave: CryptoKey): Promise<TrabajoOffline> {
  const datos = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: registro.iv, additionalData: AAD }, clave, registro.contenido);
  return JSON.parse(new TextDecoder().decode(datos)) as TrabajoOffline;
}
export function mismaCuenta(trabajo: TrabajoOffline, usuario: { id: string; organizacion: { id: string } }): boolean {
  return trabajo.usuarioId === usuario.id && trabajo.organizacionId === usuario.organizacion.id;
}
export function puedeRegistrarOffline(trabajo: TrabajoOffline, habilitado: boolean, ahora = Date.now()): boolean {
  return habilitado && ahora < trabajo.venceEn;
}
function abrir(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const solicitud = indexedDB.open('semilla-trabajo-offline-v1', 1);
    solicitud.onupgradeneeded = () => solicitud.result.createObjectStore('boveda');
    solicitud.onsuccess = () => resolve(solicitud.result);
    solicitud.onerror = () => reject(solicitud.error);
    solicitud.onblocked = () => reject(new Error('Cerrá las otras ventanas de SEMILLA.'));
  });
}
export async function leerBoveda(): Promise<RegistroBoveda | undefined> {
  const db = await abrir();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('boveda', 'readonly');
      const req = tx.objectStore('boveda').get('actual');
      tx.oncomplete = () => resolve(req.result as RegistroBoveda | undefined);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally { db.close(); }
}
/** CAS transaccional: una segunda pestaña no puede sobrescribir un borrador más reciente. */
export async function escribirBoveda(registro: Cifrado, revision: number | null, habilitado: boolean): Promise<RegistroBoveda> {
  const db = await abrir();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('boveda', 'readwrite');
      const store = tx.objectStore('boveda');
      const req = store.get('actual');
      const nuevo: RegistroBoveda = { ...registro, revision: (revision ?? 0) + 1, habilitado };
      let conflicto = false;
      req.onsuccess = () => {
        const anterior = req.result as RegistroBoveda | undefined;
        if ((anterior?.revision ?? null) !== revision) { conflicto = true; tx.abort(); return; }
        store.put(nuevo, 'actual');
      };
      tx.oncomplete = () => resolve(nuevo);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(conflicto ? new Error('Otra ventana modificó el trabajo local. Bloqueá y volvé a abrir la jornada.') : tx.error);
    });
  } finally { db.close(); }
}
/** El cierre de sesión bloquea el acceso offline; no destruye pendientes cifrados. */
export async function bloquearAccesoOffline(): Promise<void> {
  const db = await abrir();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('boveda', 'readwrite');
      const store = tx.objectStore('boveda');
      const req = store.get('actual');
      req.onsuccess = () => {
        const actual = req.result as RegistroBoveda | undefined;
        if (actual) store.put({ ...actual, revision: actual.revision + 1, habilitado: false }, 'actual');
      };
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
      tx.onerror = () => reject(tx.error);
    });
  } finally { db.close(); }
}
