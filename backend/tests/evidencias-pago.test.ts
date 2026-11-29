import {test} from 'node:test';
import assert from 'node:assert/strict';
import {archivoEvidenciaValido,mimeEvidenciaValido,tipoEvidenciaValido} from '../src/modules/pagos/evidencias-pago.domain.js';
test('Evidencias de pago: formatos y tipos permitidos',()=>{
 for(const mime of ['application/pdf','image/jpeg','image/png'])assert.equal(mimeEvidenciaValido(mime),true);
 for(const mime of ['text/html','image/svg+xml','application/javascript','application/octet-stream'])assert.equal(mimeEvidenciaValido(mime),false);
 for(const tipo of ['RECIBO_FIRMADO','COMPROBANTE_TRANSFERENCIA','ENTREGA_CHEQUE','COBRO_CHEQUE','OTRO'])assert.equal(tipoEvidenciaValido(tipo),true);
 assert.equal(tipoEvidenciaValido('INVALIDO'),false);
});
test('Evidencias de pago: firma de archivo y límites de tamaño',()=>{
 assert.equal(archivoEvidenciaValido('application/pdf',Buffer.from('%PDF-1.7')),true);
 assert.equal(archivoEvidenciaValido('image/jpeg',Buffer.from([255,216,255,224])),true);
 assert.equal(archivoEvidenciaValido('image/png',Buffer.from([137,80,78,71,13,10,26,10])),true);
 assert.equal(archivoEvidenciaValido('application/pdf',Buffer.from('<html>')),false);
 assert.equal(archivoEvidenciaValido('image/jpeg',Buffer.from('%PDF-1.7')),false);
 assert.equal(archivoEvidenciaValido('image/png',Buffer.alloc(0)),false);
 const grande=Buffer.alloc(10*1024*1024+1);grande.write('%PDF-');
 assert.equal(archivoEvidenciaValido('application/pdf',grande),false);
});
