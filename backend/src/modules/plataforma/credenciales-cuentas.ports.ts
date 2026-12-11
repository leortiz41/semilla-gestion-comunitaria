import type {CuentaConCredencialTemporal} from '../../shared/credenciales/credenciales.domain.js';

export interface EmisionCredencialesPlataforma {
  reemitirCredencialTemporalAdministrador(entrada: {
    organizacionId: string;
    usuarioId: string;
    superadministradorId: string;
    permitirOtrosRoles: boolean;
  }): Promise<{cuenta: CuentaConCredencialTemporal; contrasenaTemporal: string}>;
}
