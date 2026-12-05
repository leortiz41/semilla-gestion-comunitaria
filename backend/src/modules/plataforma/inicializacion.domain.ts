import {createHash,timingSafeEqual} from 'node:crypto';
export const CORREO_SUPERADMINISTRADOR_INICIAL = 'leortiz41@gmail.com';

export const MAX_INTENTOS = 5;
export const VENTANA_INTENTOS_MS = 15 * 60 * 1000;
export const BLOQUEO_MS = 15 * 60 * 1000;

type ResultadoConsulta<Row extends object = Record<string, unknown>> = { rows: Row[] };

export interface ClienteInicializacion {
  query<Row extends object = Record<string, unknown>>(
    query: string,
    values?: unknown[],
  ): Promise<ResultadoConsulta<Row>>;
  release(): void;
}

export interface ConjuntoConexionesInicializacion {
  query<Row extends object = Record<string, unknown>>(
    query: string,
    values?: unknown[],
  ): Promise<ResultadoConsulta<Row>>;
  connect(): Promise<ClienteInicializacion>;
}

export interface EstadoInicializacion {
  consumido_en: Date | string | null;
  usuario_id: string | null;
  intentos_fallidos: number;
  ventana_intentos_inicia_en: Date | string | null;
  bloqueado_hasta: Date | string | null;
}

export class ErrorInicializacion extends Error {
  constructor(
    public readonly codigoEstado: number,
    message: string,
    public readonly segundosReintento?: number,
  ) {
    super(message);
  }
}

export interface DependenciasInicializacion {
  conexiones?: ConjuntoConexionesInicializacion;
  secretoInstalacion?: string;
  identificadorOrganizacion?: string;
}

function resumenCriptografico(valor: string): Buffer {
  return createHash('sha256').update(valor, 'utf8').digest();
}

export function secretoDeInstalacionValido(secretoRecibido: string, secretoConfigurado: string): boolean {
  const resumenEsperado = resumenCriptografico(secretoConfigurado);
  const resumenRecibido = resumenCriptografico(secretoRecibido);
  return timingSafeEqual(resumenEsperado, resumenRecibido);
}

export function aFecha(valor: Date | string | null): Date | null {
  if (!valor) return null;
  const fecha = valor instanceof Date ? valor : new Date(valor);
  return Number.isNaN(fecha.getTime()) ? null : fecha;
}

export function segundosHasta(fecha: Date | string | null): number {
  const hasta = aFecha(fecha)?.getTime() ?? Date.now();
  return Math.max(1, Math.ceil((hasta - Date.now()) / 1000));
}

