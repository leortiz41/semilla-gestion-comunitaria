import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parametrosBusquedaFamilias,parametrosPosibleDuplicado} from '../src/modulos/familias/busquedaFamilias.ts';
test('búsqueda combina apellido, comunidad, estado y página sin enviar tenant',()=>{
 const p=parametrosBusquedaFamilias({q:' Hernández López ',campo:'apellido',estado:'activas',comunidadId:'comunidad',pagina:2});
 assert.deepEqual(Object.fromEntries(p),{q:'Hernández López',campo:'apellido',estado:'activas',comunidadId:'comunidad',pagina:'2'});
});
test('aviso de duplicidad busca nombres en todos los estados de la comunidad',()=>{
 const p=parametrosPosibleDuplicado({primerNombre:' María ',segundoNombre:'',primerApellido:'Hernández',segundoApellido:' López '},'comunidad');
 assert.deepEqual(Object.fromEntries(p),{q:'María Hernández López',campo:'todos',estado:'todas',comunidadId:'comunidad',pagina:'1'});
});
