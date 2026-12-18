export const categoriasDocumentales = [
  { codigo: 'IDENTIFICACION', nombre: 'Identificación del responsable' },
  { codigo: 'TENENCIA_TERRENO', nombre: 'Acreditación de propiedad, posesión o tenencia' },
  { codigo: 'CONSTANCIA_COMUNITARIA', nombre: 'Constancia comunitaria' },
  { codigo: 'SOLICITUD_APOYO', nombre: 'Solicitud de apoyo habitacional' },
  { codigo: 'EVALUACION_SOCIAL', nombre: 'Evaluación socioeconómica' },
  { codigo: 'ACTA_SELECCION', nombre: 'Acta de selección' },
  { codigo: 'ACTA_ENTREGA', nombre: 'Acta de entrega y recepción' },
  { codigo: 'OTRO', nombre: 'Otro documento' },
] as const;

export const categoriasFotograficas = [
 {codigo:'FOTO_FAMILIA',nombre:'Fotografía de la familia'},
 {codigo:'FOTO_VIVIENDA_ACTUAL',nombre:'Fotografía de la vivienda actual'},
] as const;
export const categoriasExpediente=[...categoriasDocumentales,...categoriasFotograficas];
export const LIMITE_ARCHIVO_FAMILIA=10*1024*1024;
export function validarArchivoFamilia(tipo:unknown,mime:unknown,datos:unknown){
 if(typeof tipo!=='string'||!categoriasExpediente.some(c=>c.codigo===tipo)||typeof mime!=='string'||!Buffer.isBuffer(datos)||!datos.length||datos.length>LIMITE_ARCHIVO_FAMILIA)return false;
 const foto=categoriasFotograficas.some(c=>c.codigo===tipo);
 if(!foto)return mime==='application/pdf'&&datos.subarray(0,5).toString('ascii')==='%PDF-';
 if(mime==='image/jpeg')return datos.length>=4&&datos[0]===255&&datos[1]===216&&datos[2]===255;
 if(mime==='image/png')return datos.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
 if(mime==='image/webp')return datos.length>=12&&datos.subarray(0,4).toString('ascii')==='RIFF'&&datos.subarray(8,12).toString('ascii')==='WEBP';
 return false;
}
