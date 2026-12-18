import type {Pool} from 'pg';
import type {DatosConfiguracion} from './configuracion.domain.js';
type DB=Pick<Pool,'query'>;
const query=`SELECT o.id AS "organizacionId",o.nombre AS "nombreOrganizacion",
 c.nombre_publico AS "nombrePublico",c.lema,c.bienvenida_titulo AS "bienvenidaTitulo",
 c.bienvenida_texto AS "bienvenidaTexto",c.color_primario AS "colorPrimario",
 c.color_secundario AS "colorSecundario",c.color_fondo AS "colorFondo",
 c.logo_base64 AS "logoBase64",c.logo_tipo AS "logoTipo",
 c.pdf_papel AS "pdfPapel",c.pdf_orientacion AS "pdfOrientacion",
 c.pdf_margen_mm AS "pdfMargenMm",c.pdf_mostrar_logo AS "pdfMostrarLogo",
 c.pdf_mostrar_lema AS "pdfMostrarLema",to_jsonb(c)->>'pdf_portada' AS "pdfPortada"
 FROM organizaciones o LEFT JOIN configuraciones_institucionales c ON c.organizacion_id=o.id
 WHERE o.id=$1 AND o.activo`;


export function consultarConfiguracion(db:DB,org:string){return db.query(query,[org]);}
export function guardarConfiguracion(db:DB,org:string,usuario:string,datosConfiguracion:DatosConfiguracion,tipo:string|null,datos:string|null){
 const conPortada=datosConfiguracion.pdfPortada!==undefined;
 return db.query(`INSERT INTO configuraciones_institucionales(
   organizacion_id,nombre_publico,lema,bienvenida_titulo,bienvenida_texto,
   color_primario,color_secundario,color_fondo,logo_base64,logo_tipo,
   pdf_papel,pdf_orientacion,pdf_margen_mm,pdf_mostrar_logo,pdf_mostrar_lema,actualizado_por_usuario_id${conPortada?",pdf_portada":""}
  ) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16${conPortada?",$17":""})
  ON CONFLICT(organizacion_id) DO UPDATE SET
   nombre_publico=EXCLUDED.nombre_publico,lema=EXCLUDED.lema,
   bienvenida_titulo=EXCLUDED.bienvenida_titulo,bienvenida_texto=EXCLUDED.bienvenida_texto,
   color_primario=EXCLUDED.color_primario,color_secundario=EXCLUDED.color_secundario,
   color_fondo=EXCLUDED.color_fondo,logo_base64=EXCLUDED.logo_base64,
   logo_tipo=EXCLUDED.logo_tipo,pdf_papel=EXCLUDED.pdf_papel,
   pdf_orientacion=EXCLUDED.pdf_orientacion,pdf_margen_mm=EXCLUDED.pdf_margen_mm,
   pdf_mostrar_logo=EXCLUDED.pdf_mostrar_logo,pdf_mostrar_lema=EXCLUDED.pdf_mostrar_lema,
   ${conPortada?"pdf_portada=EXCLUDED.pdf_portada,":""}
   actualizado_por_usuario_id=EXCLUDED.actualizado_por_usuario_id,actualizado_en=NOW()
  RETURNING organizacion_id`,[
   org,datosConfiguracion.nombrePublico.trim(),datosConfiguracion.lema.trim(),datosConfiguracion.bienvenidaTitulo.trim(),datosConfiguracion.bienvenidaTexto.trim(),
   datosConfiguracion.colorPrimario.toUpperCase(),datosConfiguracion.colorSecundario.toUpperCase(),datosConfiguracion.colorFondo.toUpperCase(),
   datos,tipo,datosConfiguracion.pdfPapel,datosConfiguracion.pdfOrientacion,datosConfiguracion.pdfMargenMm,datosConfiguracion.pdfMostrarLogo,datosConfiguracion.pdfMostrarLema,usuario,...(conPortada?[datosConfiguracion.pdfPortada]:[]),
  ]);
}
export function auditarConfiguracion(db:DB,usuario:string,org:string,anterior:Record<string,unknown>,datosConfiguracion:DatosConfiguracion){
 return db.query(`INSERT INTO bitacora_auditoria
   (usuario_id,accion,nombre_entidad,entidad_id,valores_anteriores,valores_nuevos)
   VALUES($1,'CONFIGURAR_IDENTIDAD_INSTITUCIONAL','configuraciones_institucionales',$2,$3::jsonb,$4::jsonb)`,[usuario,org,JSON.stringify({nombre:anterior.nombrePublico,colorPrimario:anterior.colorPrimario}),JSON.stringify({nombre:datosConfiguracion.nombrePublico,colorPrimario:datosConfiguracion.colorPrimario,pdfPapel:datosConfiguracion.pdfPapel,logoActualizado:true,portadaActualizada:datosConfiguracion.pdfPortada!==undefined&&datosConfiguracion.pdfPortada!==anterior.pdfPortada})]);
}
