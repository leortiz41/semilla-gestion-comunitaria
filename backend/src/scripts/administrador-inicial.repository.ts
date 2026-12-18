import type { Pool, PoolClient } from 'pg';

type Consulta = Pick<Pool, 'query'>;

export async function existeCorreo(db: Consulta, email: string) {
  const result = await db.query('SELECT id FROM usuarios WHERE LOWER(email) = LOWER($1)', [email]);
  return result.rows.length > 0;
}

export async function buscarRolAdministrador(db: Consulta) {
  const result = await db.query<{id: string}>(
    "SELECT id FROM roles WHERE nombre = 'ADMINISTRADOR' AND activo = TRUE LIMIT 1",
  );
  return result.rows[0]?.id;
}

export async function bloquearOrganizacion(client: PoolClient, slug: string) {
  const result = await client.query<{id: string}>(
    'SELECT id FROM organizaciones WHERE slug = $1 AND activo = TRUE FOR UPDATE',
    [slug],
  );
  return result.rows[0]?.id;
}

export async function existeAdministrador(client: PoolClient, organizacionId: string) {
  const result = await client.query(
    `SELECT 1 FROM usuarios u JOIN usuarios_roles ur ON ur.usuario_id = u.id
     JOIN roles r ON r.id = ur.rol_id
     WHERE u.organizacion_id = $1 AND r.nombre = 'ADMINISTRADOR' LIMIT 1`,
    [organizacionId],
  );
  return result.rows.length > 0;
}

export async function insertarAdministrador(
  client: PoolClient, email: string, passwordHash: string, organizacionId: string, rolId: string,
) {
  const result = await client.query<{id: string}>(
    `INSERT INTO usuarios (email, hash_contrasena, organizacion_id, debe_cambiar_contrasena)
     VALUES ($1, $2, $3, TRUE) RETURNING id`,
    [email, passwordHash, organizacionId],
  );
  await client.query(
    'INSERT INTO usuarios_roles (usuario_id, rol_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
    [result.rows[0].id, rolId],
  );
}
