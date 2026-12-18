import test from 'node:test';
import assert from 'node:assert/strict';
import {catalogoPlantillas,validarPlantilla,esTipoPlantilla} from '../src/modules/configuracion/plantillas.domain.js';
const base={titulo:'Orden institucional',campos:[...catalogoPlantillas.orden_desembolso.obligatorios],firmas:['Recibido por'],pie:'Archivo',color:'#286b48',mostrarLogo:true,mostrarLema:false};
test('plantillas: admite orden de campos y normaliza color',()=>{
 const campos=[...base.campos].reverse();
 assert.deepEqual(validarPlantilla('orden_desembolso',{...base,campos})?.campos,campos);
 assert.equal(validarPlantilla('orden_desembolso',base)?.color,'#286B48');
});
test('plantillas: protege campos obligatorios y rechaza duplicados',()=>{
 assert.equal(validarPlantilla('orden_desembolso',{...base,campos:base.campos.filter(c=>c!=='monto')}),null);
 assert.equal(validarPlantilla('orden_desembolso',{...base,campos:[...base.campos,'monto']}),null);
});
test('plantillas: rechaza tipos, campos y propiedades no autorizados',()=>{
 assert.equal(esTipoPlantilla('__proto__'),false);
 assert.equal(validarPlantilla('orden_desembolso',{...base,campos:[...base.campos,'saldoInventado']}),null);
 assert.equal(validarPlantilla('orden_desembolso',{...base,organizacionId:'otra'}),null);
 assert.equal(validarPlantilla('orden_desembolso',{...base,color:'red;display:none'}),null);
 assert.equal(validarPlantilla('orden_desembolso',{...base,firmas:Array(5).fill('Firma')}),null);
});
test('plantillas: todos los formatos conservan campos obligatorios',()=>{
 for(const [tipo,c] of Object.entries(catalogoPlantillas)){
  assert.ok(validarPlantilla(tipo,{...base,campos:c.obligatorios}));
  assert.equal(validarPlantilla(tipo,{...base,campos:[]}),null);
 }
});
