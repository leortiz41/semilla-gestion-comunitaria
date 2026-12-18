import test from 'node:test';
import assert from 'node:assert/strict';
import {validarDiseno} from '../src/modules/configuracion/plantillas-diseno.domain.js';
const campo={tipo:'campo',valor:'monto',ancho:2,alineacion:'left',tamano:12,negrita:false};
const base={esquema:1,fuente:'Arial',papel:'A4',orientacion:'portrait',margen:15,bloques:[campo]};
test('diseño: admite bloques y protege correspondencia con campos',()=>{
 assert.ok(validarDiseno(base,['monto']));
 assert.equal(validarDiseno({...base,bloques:[]},['monto']),null);
 assert.equal(validarDiseno({...base,bloques:[campo,campo]},['monto']),null);
 assert.equal(validarDiseno({...base,bloques:[{...campo,valor:'otro'}]},['monto']),null);
});
test('diseño: rechaza propiedades y tamaños fuera de catálogo',()=>{
 assert.equal(validarDiseno({...base,fuente:'url(x)'},['monto']),null);
 assert.equal(validarDiseno({...base,margen:0},['monto']),null);
 assert.equal(validarDiseno({...base,bloques:[{...campo,tamano:99}]},['monto']),null);
 assert.equal(validarDiseno({...base,bloques:[{...campo,html:'<script>'}]},['monto']),null);
});
