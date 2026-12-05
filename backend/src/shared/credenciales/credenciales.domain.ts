import {randomBytes} from 'node:crypto';
type ResultadoConsulta<Fila extends object = Record<string, unknown>> = {
  rows: Fila[];
};

export interface ClienteCredencialesTemporales {
  query<Fila extends object = Record<string, unknown>>(
    consulta: string,
    valores?: unknown[],
  ): Promise<ResultadoConsulta<Fila>>;
  release(): void;
}

export interface ConjuntoConexionesCredencialesTemporales {
  connect(): Promise<ClienteCredencialesTemporales>;
}

export interface CuentaConCredencialTemporal {
  id: string;
  email: string;
  activo: boolean;
  debeCambiarContrasena: boolean;
  roles: string[];
}

export class ErrorCredencialTemporal extends Error {
  constructor(public readonly codigoEstado: number, mensaje: string) {
    super(mensaje);
  }
}

export function generarContrasenaTemporal(): string {
  // El prefijo garantiza los requisitos de complejidad; el resto es aleatorio.
  return `Aa1-${randomBytes(18).toString('base64url')}`;
}

