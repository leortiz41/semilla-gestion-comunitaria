import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import type {Pool} from 'pg';
import {confirmarDesembolso,ErrorDesembolso} from '../src/modules/pagos/desembolsos.service.js';
import {tiposEvidenciaPago} from '../src/modules/pagos/evidencias-pago.domain.js';
import type {AlmacenamientoPagos} from '../src/modules/pagos/almacenamiento-pagos.port.js';

const actor={sub:'admin',organizacionId:'org',roles:['ADMINISTRADOR']};
const entrega={fechaEntrega:'2025-01-01',receptor:'Beneficiario',observaciones:''};
test('Confirmación real: respaldo flexible, aislamiento, saldo y auditoría',async t=>{
 const db=new PGlite();
 try{
 await db.exec(`
 CREATE TABLE comunidades(id text PRIMARY KEY,organizacion_id text);
 CREATE TABLE proyectos(id text PRIMARY KEY,comunidad_id text);
 CREATE TABLE solicitudes_pago(id text PRIMARY KEY,proyecto_id text,estado text,valor_solicitado numeric,actualizado_en timestamptz);
 CREATE TABLE pagos(id text PRIMARY KEY,solicitud_pago_id text,estado_pago text,monto numeric,registrado_por_usuario_id text,metodo_pago text,confirmado_por_usuario_id text,confirmado_en timestamptz,actualizado_en timestamptz,fecha_entrega date,receptor_entrega text,observaciones_entrega text,autoconfirmado boolean);
 CREATE TABLE evidencias_desembolso(id text PRIMARY KEY,pago_id text,tipo text,clave_r2 text,tipo_mime text,creado_en timestamptz DEFAULT now());
 CREATE TABLE bitacora_auditoria(usuario_id text,accion text,nombre_entidad text,entidad_id text,valores_nuevos jsonb);
 INSERT INTO comunidades VALUES ('c','org');
 INSERT INTO proyectos VALUES ('p','c');
 INSERT INTO solicitudes_pago(id,proyecto_id,estado,valor_solicitado) VALUES ('s','p','APROBADA',100);
 INSERT INTO pagos(id,solicitud_pago_id,estado_pago,monto,registrado_por_usuario_id,metodo_pago) VALUES ('a','s','REGISTRADO',100,'autor','CHEQUE');
 `);
 const pool={connect:async()=>({query:(sql:string,args?:unknown[])=>db.query(sql,args),release:()=>{}})} as unknown as Pool;
 let existe=true;
 const storage:AlmacenamientoPagos={disponible:()=>true,verificar:async()=>existe,cargar:async()=>{},leer:async()=>({datos:new Uint8Array(),mime:'application/pdf'}),eliminar:async()=>{}};
 const confirmar=(a=actor)=>confirmarDesembolso(pool,a,'a',entrega,storage);
 const rechazar=(status:number)=> (e:unknown)=>e instanceof ErrorDesembolso&&e.status===status;
 const evidencia=async(tipo:string,org='org')=>{
 await db.exec('DELETE FROM evidencias_desembolso');
 await db.query("INSERT INTO evidencias_desembolso(id,pago_id,tipo,clave_r2,tipo_mime) VALUES ('doc','a',$1,$2,'application/pdf')",[tipo,`organizaciones/${org}/pagos/a/doc`]);
 };
 await t.test('sin respaldo se rechaza',async()=>{await assert.rejects(confirmar(),rechazar(409));});
 await t.test('archivo inexistente se rechaza',async()=>{await evidencia('RECIBO_FIRMADO');existe=false;try{await assert.rejects(confirmar(),rechazar(409));}finally{existe=true;}});
 await t.test('clave de otra organización se rechaza',async()=>{await evidencia('RECIBO_FIRMADO','otra');await assert.rejects(confirmar(),rechazar(409));});
 await t.test('actor de otra organización se rechaza',async()=>{await evidencia('RECIBO_FIRMADO');await assert.rejects(confirmar({...actor,organizacionId:'otra'}),rechazar(404));});
 await t.test('campo y coordinador autor no pueden confirmar',async()=>{
 await assert.rejects(confirmar({...actor,roles:['CAMPO']}),rechazar(403));
 await assert.rejects(confirmar({...actor,sub:'autor',roles:['COORDINADOR']}),rechazar(403));
 });
 await t.test('exceso de saldo se rechaza',async()=>{
 await db.exec("UPDATE pagos SET monto=101 WHERE id='a'");
 try{await assert.rejects(confirmar(),rechazar(409));}finally{await db.exec("UPDATE pagos SET monto=100 WHERE id='a'");}
 });
 for(const tipo of tiposEvidenciaPago){
 await t.test('cheque admite respaldo '+tipo,async()=>{
 await db.exec("UPDATE pagos SET estado_pago='REGISTRADO' WHERE id='a'; UPDATE solicitudes_pago SET estado='APROBADA' WHERE id='s'; DELETE FROM bitacora_auditoria;");
 await evidencia(tipo);
 assert.deepEqual(await confirmar(),{id:'a',estado:'CONFIRMADO'});
 assert.equal((await db.query("SELECT estado_pago FROM pagos WHERE id='a'")).rows[0].estado_pago,'CONFIRMADO');
 assert.equal((await db.query("SELECT estado FROM solicitudes_pago WHERE id='s'")).rows[0].estado,'PAGADA');
 const audit=await db.query<{accion:string;valores_nuevos:{evidencias:string[]}}>('SELECT accion,valores_nuevos FROM bitacora_auditoria');
 assert.equal(audit.rows.length,1);
 assert.equal(audit.rows[0].accion,'CONFIRMAR_ABONO');
 assert.deepEqual(audit.rows[0].valores_nuevos.evidencias,['doc']);
 await assert.rejects(confirmar(),rechazar(409));
 });
 }
 }finally{await db.close();}
});
