export const tiposEvidenciaPago=['RECIBO_FIRMADO','COMPROBANTE_TRANSFERENCIA','ENTREGA_CHEQUE','COBRO_CHEQUE','OTRO'] as const;
export type TipoEvidenciaPago=typeof tiposEvidenciaPago[number];
export const mimesEvidenciaPago=['application/pdf','image/jpeg','image/png'] as const;
export type MimeEvidenciaPago=typeof mimesEvidenciaPago[number];
export function tipoEvidenciaValido(v:unknown):v is TipoEvidenciaPago{return typeof v==='string'&&(tiposEvidenciaPago as readonly string[]).includes(v);}
export function mimeEvidenciaValido(v:unknown):v is MimeEvidenciaPago{return typeof v==='string'&&(mimesEvidenciaPago as readonly string[]).includes(v);}
export function archivoEvidenciaValido(mime:MimeEvidenciaPago,datos:Buffer){
 if(!datos.length||datos.length>10*1024*1024)return false;
 if(mime==='application/pdf')return datos.subarray(0,5).toString('ascii')==='%PDF-';
 if(mime==='image/jpeg')return datos.length>=4&&datos[0]===255&&datos[1]===216&&datos[2]===255;
 return datos.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
}
