export interface QueryRunner {
  query: (...args: any[]) => Promise<any>;
}

export interface UsuarioRow {
  id: string;
  email: string;
  hash_contrasena: string;
  version_credenciales: number;
  activo: boolean;
  debe_cambiar_contrasena: boolean;
  nombre: string | null;
  organizacion_id: string;
  organizacion_nombre: string;
  organizacion_slug: string;
}

export interface OrganizacionAutenticada {
  id: string;
  nombre: string;
  slug: string;
}

export interface UsuarioAutenticado {
  id: string;
  email: string;
  nombre: string | null;
  organizacion: OrganizacionAutenticada;
  roles: string[];
  permisos: string[];
  debeCambiarContrasena: boolean;
}

export interface LoginResult {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  usuario: UsuarioAutenticado;
}

export class AuthError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
  ) {
    super(message);
  }
}

