import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';

const src = ruta => new URL(`../src/${ruta}`, import.meta.url);

test('controles compartidos agrupan componente y estilos sin duplicar rutas antiguas', () => {
  for (const [carpeta, componente, css] of [
    ['boton', 'Boton.tsx', 'boton.css'],
    ['modal-operativo', 'ModalOperativo.tsx', 'modalOperativo.css'],
    ['tarjeta-indicador', 'TarjetaIndicador.tsx', 'tarjetaIndicador.css'],
  ]) {
    const base = `shared/componentes/${carpeta}`;
    assert.ok(existsSync(src(`${base}/${css}`)), `Faltan estilos de ${carpeta}`);
    assert.ok(readFileSync(src(`${base}/${componente}`), 'utf8').includes(`import './${css}';`));
  }
  for (const ruta of [
    'shared/componentes/Boton.tsx', 'shared/componentes/boton.css',
    'shared/componentes/ModalOperativo.tsx', 'shared/componentes/modalOperativo.css',
    'componentes/TarjetaIndicador.tsx', 'estilos/componentes/tarjetaIndicador.css',
  ]) assert.ok(!existsSync(src(ruta)), `Ruta anterior duplicada: ${ruta}`);
});
