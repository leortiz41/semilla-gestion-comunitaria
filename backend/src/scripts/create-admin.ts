import * as repo from './administrador-inicial.repository.js';
import 'dotenv/config';
import { databasePool } from '../config/database.js';
import { hashPassword } from '../security/password.js';

async function main(): Promise<void> {
  const email = process.env.SEMILLA_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEMILLA_ADMIN_PASSWORD;
  const organizacionSlug = process.env.SEMILLA_ADMIN_ORGANIZACION_SLUG?.trim().toLowerCase();

  if (!email || !password || !organizacionSlug) {
    throw new Error('Configure SEMILLA_ADMIN_EMAIL, SEMILLA_ADMIN_PASSWORD y SEMILLA_ADMIN_ORGANIZACION_SLUG antes de ejecutar este script.');
  }

  if (!databasePool) {
    throw new Error('DATABASE_URL no está configurada.');
  }

  if (await repo.existeCorreo(databasePool, email)) {
    throw new Error(`Ya existe un usuario con el correo ${email}.`);
  }

  const rolId = await repo.buscarRolAdministrador(databasePool);
  if (!rolId) {
    throw new Error('No existe el rol ADMINISTRADOR. Aplique primero los scripts SQL de Semilla.');
  }

  const passwordHash = await hashPassword(password);
  const client = await databasePool.connect();

  try {
    await client.query('BEGIN');
    const organizacionId = await repo.bloquearOrganizacion(client, organizacionSlug);
    if (!organizacionId) throw new Error('No existe una organización activa con el slug indicado.');

    if (await repo.existeAdministrador(client, organizacionId)) {
      throw new Error('La organización ya tiene un administrador; use la gestión normal de usuarios.');
    }

    await repo.insertarAdministrador(client, email, passwordHash, organizacionId, rolId);
    await client.query('COMMIT');

    console.log(`Administrador inicial creado correctamente: ${email}`);
    console.log('El usuario deberá cambiar su contraseña después del primer inicio de sesión.');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

main()
  .catch((error) => {
    console.error('No fue posible crear el administrador inicial:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await databasePool?.end();
  });
