import { limitarAccesoDonante } from '../../security/acceso-donante.js';
import type { Pool, PoolClient } from 'pg';
import { hashPassword, validateNewPassword, verifyPassword } from '../../security/password.js';
import {
  createAccessToken,
  createRefreshToken,
  getAccessTokenTtlSeconds,
  getRefreshTokenExpiresAt,
  hashRefreshToken,
} from '../../security/token.js';

import {AuthError,type QueryRunner,type UsuarioRow,type UsuarioAutenticado,type LoginResult} from './auth.domain.js';
export {AuthError} from './auth.domain.js';
export type {UsuarioAutenticado,OrganizacionAutenticada,LoginResult} from './auth.domain.js';
import * as repo from './auth.repository.js';
export function crearServicioAuth(conexion:Pick<Pool, 'connect' | 'query'> | null){
function getPool() {
  if (!conexion) {
    throw new AuthError(503, 'La base de datos no está configurada.');
  }

  return conexion;
}

async function loadAuthorization(usuarioId: string, runner: QueryRunner): Promise<{
  roles: string[];
  permisos: string[];
}> {
  const rolesResult = await repo.rolesUsuario(runner,usuarioId);

  const permissionsResult = await repo.permisosUsuario(runner,usuarioId);

  return limitarAccesoDonante(
    rolesResult.rows.map((row: { nombre: string }) => row.nombre),
    permissionsResult.rows.map((row: { codigo: string }) => row.codigo),
  );
}

async function insertRefreshToken(
  runner: QueryRunner,
  usuarioId: string,
  ipAddress: string | null,
  userAgent: string | null,
): Promise<string> {
  const refreshToken = createRefreshToken();
  const tokenHash = hashRefreshToken(refreshToken);

  await repo.insertarToken(runner,usuarioId,tokenHash,getRefreshTokenExpiresAt(),ipAddress,userAgent);

  return refreshToken;
}

function toAuthenticatedUser(
  usuario: Pick<
    UsuarioRow,
    | 'id'
    | 'email'
    | 'nombre'
    | 'debe_cambiar_contrasena'
    | 'organizacion_id'
    | 'organizacion_nombre'
    | 'organizacion_slug'
  >,
  roles: string[],
  permisos: string[],
): UsuarioAutenticado {
  return {
    id: usuario.id,
    email: usuario.email,
    nombre: usuario.nombre,
    organizacion: {
      id: usuario.organizacion_id,
      nombre: usuario.organizacion_nombre,
      slug: usuario.organizacion_slug,
    },
    roles,
    permisos,
    debeCambiarContrasena: usuario.debe_cambiar_contrasena,
  };
}

function buildAccessToken(usuario: UsuarioAutenticado,versionCredenciales:number): string {
  return createAccessToken({
    usuarioId: usuario.id,
    email: usuario.email,
    organizacionId: usuario.organizacion.id,
    roles: usuario.roles,
    permisos: usuario.permisos,
    debeCambiarContrasena: usuario.debeCambiarContrasena,
    versionCredenciales,
  });
}

async function login(
  email: string,
  password: string,
  metadata: { ipAddress: string | null; userAgent: string | null },
): Promise<LoginResult> {
  if (!email.trim() || !password) {
    throw new AuthError(400, 'Correo y contraseña son obligatorios.');
  }

  const pool = getPool();
  const client=await pool.connect();
  try{
    await client.query('BEGIN');
    const result=await repo.buscarUsuarioPorEmail(client,email,true);
    const usuario=result.rows[0] as UsuarioRow|undefined;
    if(!usuario||!usuario.activo||!(await verifyPassword(password,usuario.hash_contrasena)))
      throw new AuthError(401,'Credenciales inválidas.');
    const {roles,permisos}=await loadAuthorization(usuario.id,client);
    const authenticatedUser=toAuthenticatedUser(usuario,roles,permisos);
    const refreshToken=await insertRefreshToken(client,usuario.id,metadata.ipAddress,metadata.userAgent);
    await repo.registrarUltimoAcceso(client,usuario.id);
    await repo.auditarInicio(client,usuario.id,metadata.ipAddress,metadata.userAgent);
    const accessToken=buildAccessToken(authenticatedUser,usuario.version_credenciales);
    await client.query('COMMIT');
    return {accessToken,refreshToken,expiresIn:getAccessTokenTtlSeconds(),usuario:authenticatedUser};
  }catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}
}

async function refreshSession(
  refreshToken: string,
  metadata: { ipAddress: string | null; userAgent: string | null },
): Promise<LoginResult> {
  if (!refreshToken) {
    throw new AuthError(401, 'No existe una sesión para renovar.');
  }

  const pool = getPool();
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    await repo.bloquearUsuarioPorRefresh(client,hashRefreshToken(refreshToken));
    const result = await repo.bloquearSesion(client,hashRefreshToken(refreshToken));

    const row = result.rows[0] as
      | {
          id: string;
          usuario_id: string;
          email: string;
          debe_cambiar_contrasena: boolean;
          version_credenciales: number;
          nombre: string | null;
          organizacion_id: string;
          organizacion_nombre: string;
          organizacion_slug: string;
        }
      | undefined;

    if (!row) {
      throw new AuthError(401, 'La sesión ya no es válida.');
    }

    await repo.revocarToken(client,row.id);

    const { roles, permisos } = await loadAuthorization(row.usuario_id, client);
    const usuario = toAuthenticatedUser(
      {
        id: row.usuario_id,
        email: row.email,
        nombre: row.nombre,
        debe_cambiar_contrasena: row.debe_cambiar_contrasena,
        organizacion_id: row.organizacion_id,
        organizacion_nombre: row.organizacion_nombre,
        organizacion_slug: row.organizacion_slug,
      },
      roles,
      permisos,
    );

    const nextRefreshToken = await insertRefreshToken(
      client,
      row.usuario_id,
      metadata.ipAddress,
      metadata.userAgent,
    );

    await client.query('COMMIT');

    return {
      accessToken: buildAccessToken(usuario,row.version_credenciales),
      refreshToken: nextRefreshToken,
      expiresIn: getAccessTokenTtlSeconds(),
      usuario,
    };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function logout(refreshToken: string | undefined, usuarioId?: string): Promise<void> {
  if (!refreshToken) {
    return;
  }

  const pool = getPool();
  const result = await repo.revocarPorHash(pool,hashRefreshToken(refreshToken));

  const auditedUserId = usuarioId ?? (result.rows[0] as { usuario_id?: string } | undefined)?.usuario_id;

  if (auditedUserId) {
    await repo.auditarCierre(pool,auditedUserId);
  }
}

async function getCurrentUser(usuarioId: string): Promise<UsuarioAutenticado> {
  const pool = getPool();
  const result = await repo.buscarUsuarioActual(pool,usuarioId);

  const row = result.rows[0] as
    | {
        id: string;
        email: string;
        debe_cambiar_contrasena: boolean;
        nombre: string | null;
        organizacion_id: string;
        organizacion_nombre: string;
        organizacion_slug: string;
      }
    | undefined;

  if (!row) {
    throw new AuthError(404, 'Usuario no encontrado.');
  }

  const { roles, permisos } = await loadAuthorization(usuarioId, pool);
  return toAuthenticatedUser(row, roles, permisos);
}

async function changePassword(
  usuarioId: string,
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  validateNewPassword(newPassword);

  const pool = getPool();
  const nextHash = await hashPassword(newPassword);
  const client: PoolClient = await pool.connect();
  try {
    await client.query('BEGIN');
    const result=await repo.bloquearHashUsuario(client,usuarioId);
    const row=result.rows[0] as {hash_contrasena:string}|undefined;
    if(!row||!(await verifyPassword(currentPassword,row.hash_contrasena)))
      throw new AuthError(401,'La contraseña actual no es correcta.');
    await repo.actualizarContrasena(client,nextHash,usuarioId);
    await repo.revocarSesiones(client,usuarioId);
    await repo.auditarCambio(client,usuarioId);
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

return {login,refreshSession,logout,getCurrentUser,changePassword};
}
