import type {Pool} from 'pg';
import type {FilaBusqueda,TipoBusqueda} from './busqueda.domain.js';
// Cada categoría tiene una consulta fija. Los tokens son literales parametrizados, nunca patrones SQL.
const consultas:Record<TipoBusqueda,string>={
 familias:`SELECT f.id,COALESCE(NULLIF(concat_ws(' ',rp.primer_nombre,rp.segundo_nombre,rp.primer_apellido,rp.segundo_apellido),''),NULLIF(f.nombre_referencia,''),'FAM-'||f.codigo_expediente) AS titulo,
 'FAM-'||f.codigo_expediente AS codigo,c.nombre AS detalle,
 concat_ws(' ',f.nombre_referencia,'FAM-'||f.codigo_expediente,c.nombre,rp.primer_nombre,rp.segundo_nombre,rp.primer_apellido,rp.segundo_apellido,
 (SELECT string_agg(concat_ws(' ',p.primer_nombre,p.segundo_nombre,p.primer_apellido,p.segundo_apellido),' ') FROM miembros_familia m JOIN personas p ON p.id=m.persona_id WHERE m.familia_id=f.id AND m.fecha_salida IS NULL)) AS texto
 FROM familias f JOIN comunidades c ON c.id=f.comunidad_id
 LEFT JOIN miembros_familia rm ON rm.familia_id=f.id AND rm.fecha_salida IS NULL AND rm.referente_tipo IS NOT NULL
 LEFT JOIN personas rp ON rp.id=rm.persona_id WHERE c.organizacion_id=$1`,
 comunidades:`SELECT c.id,c.nombre AS titulo,NULL::text AS codigo,concat_ws(' · ',c.municipio,c.departamento) AS detalle,concat_ws(' ',c.nombre,c.municipio,c.departamento) AS texto FROM comunidades c WHERE c.organizacion_id=$1`,
 proyectos:`SELECT p.id,p.nombre AS titulo,NULL::text AS codigo,c.nombre AS detalle,concat_ws(' ',p.nombre,c.nombre) AS texto FROM proyectos p JOIN comunidades c ON c.id=p.comunidad_id WHERE c.organizacion_id=$1`,
 donantes:`SELECT d.id,d.nombre AS titulo,NULL::text AS codigo,CASE WHEN d.activo THEN 'Activo' ELSE 'Inactivo' END AS detalle,
 concat_ws(' ',d.nombre,(SELECT string_agg(b.lider,' ') FROM brigadas_donantes b WHERE b.donante_id=d.id)) AS texto FROM donantes d WHERE d.organizacion_id=$1`,
 pagos:`SELECT sp.id,COALESCE(NULLIF(sp.concepto,''),'Solicitud de pago') AS titulo,NULL::text AS codigo,p.nombre AS detalle,
 concat_ws(' ',sp.concepto,p.nombre,pr.nombre_comercial,per.primer_nombre,per.primer_apellido) AS texto
 FROM solicitudes_pago sp JOIN proyectos p ON p.id=sp.proyecto_id JOIN comunidades c ON c.id=p.comunidad_id
 LEFT JOIN proveedores pr ON pr.id=sp.proveedor_id AND pr.organizacion_id=$1
 LEFT JOIN personal_contratado pc ON pc.id=sp.personal_contratado_id AND pc.proyecto_id=p.id
 LEFT JOIN personas per ON per.id=pc.persona_id
 WHERE c.organizacion_id=$1 AND ($3::uuid IS NULL OR sp.solicitado_por_usuario_id=$3)
 AND (sp.proveedor_id IS NULL OR pr.id IS NOT NULL) AND (sp.personal_contratado_id IS NULL OR pc.id IS NOT NULL)`
};
export async function buscarCategoria(db:Pick<Pool,'query'>,tipo:TipoBusqueda,org:string,tokens:string[],autor:string|null):Promise<FilaBusqueda[]>{
 const sql=`WITH candidatos AS (${consultas[tipo]}) SELECT id,left(titulo,180) AS titulo,left(detalle,180) AS detalle,codigo
 FROM candidatos WHERE NOT EXISTS(SELECT 1 FROM unnest($2::text[]) token
 WHERE strpos(translate(lower(coalesce(texto,'')),'áéíóúüñàèìòùâêîôûäëïö','aeiouunaeiouaeiouaeio'),token)=0)
 ORDER BY CASE WHEN lower(codigo)=array_to_string($2::text[],' ') THEN 0 ELSE 1 END,titulo,id LIMIT 5`;
 const r=await db.query<FilaBusqueda>(sql,tipo==='pagos'?[org,tokens,autor]:[org,tokens]);return r.rows;
}
