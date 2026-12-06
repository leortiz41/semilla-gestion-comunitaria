import {test} from 'node:test';
import assert from 'node:assert/strict';
import {origenesPermitidos,origenPermitido} from '../src/security/origenes.js';
import {redactar,csvCampo,parametros} from '../src/modules/auditoria/auditoria.domain.js';
import {archivoEvidenciaValido} from '../src/modules/pagos/evidencias-pago.domain.js';
import {readFileSync} from 'node:fs';

test('Semana 8: producción no permite orígenes arbitrarios ni comodines',()=>{
 const permitidos=origenesPermitidos(' https://semilla-gestion-comunitaria.vercel.app, *, http://localhost:5173, https://otro.example/ruta ',true);
 assert.deepEqual([...permitidos],['https://semilla-gestion-comunitaria.vercel.app']);
 assert.equal(origenPermitido('https://semilla-gestion-comunitaria.vercel.app',permitidos),true);
 assert.equal(origenPermitido('https://malicioso.example',permitidos),false);
 assert.equal(origenPermitido('null',permitidos),false);
 assert.equal(origenPermitido('https://malicioso.example',origenesPermitidos(undefined,true)),false);
 assert.equal(origenPermitido(undefined,permitidos),true);
});
test('Semana 8: desarrollo admite localhost sin abrir acceso universal',()=>{
 const permitidos=origenesPermitidos(undefined,false);
 assert.equal(origenPermitido('http://localhost:5173',permitidos),true);
 assert.equal(origenPermitido('http://127.0.0.1:5173',permitidos),true);
 assert.equal(origenPermitido('https://otro.example',permitidos),false);
});
test('Semana 8: auditoría rechaza filtros de inyección y parametriza valores',()=>{
 assert.throws(()=>parametros({accion:"LOGIN' OR 1=1 --"}));
 const filtro=parametros({accion:'LOGIN',desde:'2026-12-01'});
 assert.deepEqual(filtro.args,['2026-12-01','LOGIN']);
 assert.ok(!filtro.condiciones.includes('LOGIN'));
 assert.ok(filtro.condiciones.includes('$3'));
});
test('Semana 8: auditoría redacta secretos anidados y neutraliza fórmulas CSV',()=>{
 assert.deepEqual(redactar({token:'secreto',datos:{email:'prueba@example.com',monto:12}}),{token:'[REDACTADO]',datos:{email:'[REDACTADO]',monto:12}});
 assert.equal(csvCampo('=1+1'),"\"'=1+1\"");
});
test('Semana 8: evidencia rechaza MIME falsificado y archivos superiores a 10 MB',()=>{
 assert.equal(archivoEvidenciaValido('application/pdf',Buffer.from('<html>archivo falso</html>')),false);
 assert.equal(archivoEvidenciaValido('application/pdf',Buffer.alloc(10*1024*1024+1)),false);
});
test('Semana 8: política y token de propiedad incluidos en frontend',()=>{
 const base=new URL('../../frontend/',import.meta.url);
 const token=readFileSync(new URL('public/verificacion.txt',base),'utf8').trim();
 assert.equal(token,'LEARN-CAP-4EC8DB14');
 assert.ok(readFileSync(new URL('index.html',base),'utf8').includes(token));
 assert.match(readFileSync(new URL('public/privacidad.html',base),'utf8'),/Política de privacidad/);
 assert.ok(readFileSync(new URL('src/App.tsx',base),'utf8').includes('/privacidad.html'));
});
