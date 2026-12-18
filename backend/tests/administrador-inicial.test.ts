import assert from 'node:assert/strict';
import test from 'node:test';
import type { Pool, PoolClient } from 'pg';
import { PGlite } from '@electric-sql/pglite';
import * as repo from '../src/scripts/administrador-inicial.repository.js';
import { consultarInformacionServidor, verificarDisponibilidad } from '../src/config/database.repository.js';

test('el alta inicial respeta la organización y obliga al cambio de contraseña', async () => {
  const db = new PGlite();
  try {
    const pool = db as unknown as Pool;
    await verificarDisponibilidad(pool);
    assert.ok((await consultarInformacionServidor(pool)).rows[0].database_name);
    await db.exec(`
      CREATE TABLE organizaciones(id text PRIMARY KEY, slug text, activo boolean);
      CREATE TABLE roles(id text PRIMARY KEY, nombre text, activo boolean);
      CREATE TABLE usuarios(id serial PRIMARY KEY, email text, hash_contrasena text,
        organizacion_id text, debe_cambiar_contrasena boolean);
      CREATE TABLE usuarios_roles(usuario_id int, rol_id text);
      INSERT INTO organizaciones VALUES ('a','uno',true),('b','dos',true),('c','tres',false);
      INSERT INTO roles VALUES ('r','ADMINISTRADOR',true);
    `);
    const rol = await repo.buscarRolAdministrador(pool);
    assert.equal(rol,'r');
    await db.transaction(async tx => {
      const client = tx as unknown as PoolClient;
      assert.equal(await repo.bloquearOrganizacion(client,'tres'),undefined);
      const org = await repo.bloquearOrganizacion(client,'uno');
      assert.equal(org,'a');
      assert.equal(await repo.existeAdministrador(client,org),false);
      await repo.insertarAdministrador(client,'prueba@example.org','hash-ficticio',org,rol);
      assert.equal(await repo.existeAdministrador(client,org),true);
      assert.equal(await repo.existeAdministrador(client,'b'),false);
    });
    assert.equal(await repo.existeCorreo(pool,'PRUEBA@example.org'),true);
    assert.deepEqual((await db.query('SELECT debe_cambiar_contrasena FROM usuarios')).rows,
      [{debe_cambiar_contrasena:true}]);
  } finally { await db.close(); }
});
