import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import type { Pool } from 'pg';
import { validarConfiguracion, respuesta } from '../src/modules/configuracion/configuracion.domain.js';
import { consultarConfiguracion, guardarConfiguracion } from '../src/modules/configuracion/configuracion.repository.js';

const imagen = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAACAAIDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAb/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAABgf/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCLAGVxf//Z';
const base = respuesta({nombreOrganizacion:'Prueba'});

test('portada opcional y limitada a JPEG normalizado', () => {
  for (const pdfPortada of [undefined, null, imagen])
    assert.equal(validarConfiguracion({...base,pdfPortada}).ok,true);
  for (const pdfPortada of ['https://example.com/foto.jpg','data:image/svg+xml;base64,AAAA',imagen.slice(0,-4),imagen+'A'.repeat(560024),true])
    assert.equal(validarConfiguracion({...base,pdfPortada}).ok,false);
});

test('la portada se conserva por organización, admite clientes anteriores y se restaura', async () => {
  const db = new PGlite();
  try {
    const repositorio = db as unknown as Pool;
    const org='00000000-0000-4000-8000-000000000001';
    const otra='00000000-0000-4000-8000-000000000002';
    await db.exec(`CREATE TABLE organizaciones(id UUID PRIMARY KEY, nombre text, activo boolean default true);
      CREATE TABLE usuarios(id UUID PRIMARY KEY);
      INSERT INTO organizaciones(id,nombre) VALUES ('${org}','Uno'),('${otra}','Dos');
      INSERT INTO usuarios VALUES ('${org}');`);
    for (const archivo of ['036_configuracion_institucional','20261218_portada_institucional'])
      await db.exec(await readFile(new URL('../../database/sql/'+archivo+'.sql',import.meta.url),'utf8'));
    async function guardar(pdfPortada?:string|null) {
      const v=validarConfiguracion({...base,pdfPortada});
      assert.ok(v.ok);
      await guardarConfiguracion(repositorio,org,org,v.configuracion,null,null);
    }
    const leer=async (id:string)=>respuesta((await consultarConfiguracion(repositorio,id)).rows[0]).pdfPortada;
    await guardar(imagen);
    await guardar();
    assert.equal(await leer(org),imagen);
    assert.equal(await leer(otra),null);
    await guardar(null);
    assert.equal(await leer(org),null);
  } finally { await db.close(); }
});
