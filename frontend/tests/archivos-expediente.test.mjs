import {test} from 'node:test';
import assert from 'node:assert/strict';
import {esFotoExpediente,validarArchivoExpediente} from '../src/modulos/familias/archivosExpediente.ts';
test('Expediente distingue documentos de terreno y fotografías privadas',()=>{
 assert.equal(esFotoExpediente('TENENCIA_TERRENO'),false);assert.equal(esFotoExpediente('FOTO_FAMILIA'),true);assert.equal(esFotoExpediente('FOTO_VIVIENDA_ACTUAL'),true);
 assert.equal(validarArchivoExpediente({size:100,type:'application/pdf'},'TENENCIA_TERRENO'),null);
 assert.equal(validarArchivoExpediente({size:100,type:'image/jpeg'},'FOTO_VIVIENDA_ACTUAL'),null);
 assert.notEqual(validarArchivoExpediente({size:100,type:'image/jpeg'},'TENENCIA_TERRENO'),null);
 assert.notEqual(validarArchivoExpediente({size:10*1024*1024+1,type:'application/pdf'},'TENENCIA_TERRENO'),null);
});
