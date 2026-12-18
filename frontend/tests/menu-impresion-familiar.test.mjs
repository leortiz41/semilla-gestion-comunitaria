import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const leer=r=>readFileSync(new URL('../src/'+r,import.meta.url),'utf8');
const carpeta='modulos/familias/componentes/impresion-expediente/';
test('Expediente presenta una sola acción de impresión con ambos formatos montados',()=>{
 const evaluacion=leer('modulos/familias/EvaluacionFamilia.tsx');
 const menu=leer(carpeta+'MenuImpresionFamilia.tsx');
 assert.equal((evaluacion.match(/<MenuImpresionFamilia\b/g)||[]).length,1);
 assert.doesNotMatch(evaluacion,/<Imprimir(?:Ficha|Expediente)Familia\b/);
 assert.match(menu,/aria-expanded=\{abierto\}/);
 assert.match(menu,/aria-controls=\{id\}/);
 assert.match(menu,/hidden=\{!abierto\}>\s*<ImprimirFichaFamilia[^\n]*\n\s*<ImprimirExpedienteFamilia/);
 assert.match(leer(carpeta+'menuImpresionFamilia.css'),/\[hidden\]\{display:none\}/);
});
test('Escape se consume en el menú abierto antes de llegar al modal',()=>{
 const menu=leer(carpeta+'MenuImpresionFamilia.tsx');
 assert.match(menu,/e.key==='Escape'&&abierto\)\{e.preventDefault\(\);e.stopPropagation\(\);cerrar\(true\)/);
 assert.match(menu,/\.focus\(\{preventScroll:true\}\)/);
 assert.match(menu,/addEventListener\('pointerdown',fuera\)/);
 assert.match(menu,/removeEventListener\('pointerdown',fuera\)/);
});
test('El menú se cierra al preparar la vista y no oculta automáticamente un error de impresión',()=>{
 const boton=leer('componentes/documentos/BotonDocumento.tsx'),hook=leer('componentes/documentos/useImpresion.ts');
 assert.match(boton,/imprimir\(\)\.then\(lista=>\{if\(lista\)alPrepararVista\?\.\(\)/);
 assert.match(hook,/return true;\s*\}catch\{/);
 assert.match(hook,/if\(!vista\)\{setError\(/);
 for(const archivo of ['ImprimirFichaFamilia.tsx','ImprimirExpedienteFamilia.tsx'])assert.match(leer(carpeta+archivo),/alPrepararVista=\{alPrepararVista\}/);
});
