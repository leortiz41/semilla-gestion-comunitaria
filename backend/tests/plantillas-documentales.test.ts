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
test('ficha familiar: usa campos de presentación y excluye observaciones privadas y galerías genéricas',()=>{
 const campos=[...catalogoPlantillas.expediente_familia.obligatorios,...catalogoPlantillas.expediente_familia.opcionales];
 const ficha={...base,campos};
 assert.ok(validarPlantilla('expediente_familia',ficha));
 assert.ok(validarPlantilla('expediente_familia',{...ficha,campos:campos.filter(c=>c!=='telefono'&&c!=='ingresoMensual'&&c!=='fotoFamilia')}));
 assert.equal(validarPlantilla('expediente_familia',{...ficha,campos:[...campos,'observaciones']}),null);
 const bloque=(tipo:string,valor:string)=>({tipo,valor,ancho:2,alineacion:'left',tamano:10,negrita:false});
 const diseno={esquema:1,fuente:'Arial',papel:'LETTER',orientacion:'portrait',margen:12,bloques:campos.map(c=>bloque('campo',c))};
 assert.ok(validarPlantilla('expediente_familia',{...ficha,diseno}));
 assert.equal(validarPlantilla('expediente_familia',{...ficha,diseno:{...diseno,bloques:[...diseno.bloques,bloque('galeria','Evidencias ajenas')]}}),null);
});
