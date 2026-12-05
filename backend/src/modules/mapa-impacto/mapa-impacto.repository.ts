import type {Pool} from 'pg';
type DB=Pick<Pool,'query'>;
export function listarProyectos(db:DB,org:string){return db.query(`SELECT p.id, p.nombre, p.estado, p.tipo, c.nombre AS comunidad
       FROM proyectos p JOIN comunidades c ON c.id = p.comunidad_id
       WHERE c.organizacion_id = $1 ORDER BY p.nombre, p.id LIMIT 500`,[org]);}
export function consultarProyecto(db:DB,proyectoId:string,org:string){return db.query(`SELECT p.id, p.nombre, p.descripcion, p.estado, p.tipo,
         c.id AS "comunidadId", c.nombre AS comunidad
       FROM proyectos p JOIN comunidades c ON c.id = p.comunidad_id
       WHERE p.id = $1 AND c.organizacion_id = $2`,[proyectoId,org]);}
export function consultarActividades(db:DB,proyectoId:string){return db.query(`SELECT a.id, a.nombre, a.descripcion, a.estado
         FROM actividades_programadas a
         WHERE a.proyecto_id = $1 ORDER BY a.fecha_inicio NULLS LAST, a.nombre, a.id LIMIT 100`,[proyectoId]);}
export function consultarAvances(db:DB,proyectoId:string){return db.query(`SELECT av.id, av.actividad_id AS "actividadId", av.fecha_avance::text AS fecha,
           av.comentarios AS descripcion, av.observaciones,
           av.cantidad_reportada::float8 AS "cantidadReportada",
           av.porcentaje_avance::float8 AS "porcentajeAvance",
           av.estado_revision AS estado
         FROM avances_proyecto av
         WHERE av.proyecto_id = $1 ORDER BY av.fecha_avance DESC, av.creado_en DESC, av.id DESC LIMIT 500`,[proyectoId]);}
export function consultarEvidencias(db:DB,proyectoId:string){return db.query(`SELECT e.id, e.avance_proyecto_id AS "avanceId", e.titulo, e.descripcion,
           e.archivo_url AS "archivoUrl", e.tipo_mime AS "tipoMime"
         FROM evidencias e
         JOIN avances_proyecto av ON av.id = e.avance_proyecto_id AND av.proyecto_id = e.proyecto_id
         WHERE e.proyecto_id = $1 AND e.tipo_mime IN ('image/jpeg','image/png','image/webp')
         ORDER BY e.creado_en DESC, e.id DESC LIMIT 1000`,[proyectoId]);}
export function consultarFoto(db:DB,evidenciaId:string,proyectoId:string,org:string){return db.query<{archivoUrl:string}>(`SELECT e.archivo_url AS "archivoUrl"
       FROM evidencias e
       JOIN proyectos p ON p.id=e.proyecto_id
       JOIN comunidades c ON c.id=p.comunidad_id
       WHERE e.id=$1 AND e.proyecto_id=$2 AND c.organizacion_id=$3
         AND e.tipo_mime IN ('image/jpeg','image/png','image/webp')`,[evidenciaId,proyectoId,org]);}
export function proyectoDeOrganizacion(db:DB,proyectoId:string,org:string){return db.query(`SELECT 1 FROM proyectos p JOIN comunidades c ON c.id=p.comunidad_id
      WHERE p.id=$1 AND c.organizacion_id=$2`,[proyectoId,org]);}
export function leerPreferencias(db:DB,usuario:string,org:string,proyectoId:string){return db.query(`SELECT configuracion FROM preferencias_mapa_impacto
        WHERE usuario_id=$1 AND organizacion_id=$2 AND proyecto_id=$3`,[usuario,org,proyectoId]);}
export function guardarPreferencias(db:DB,usuario:string,org:string,proyectoId:string,tipo:string,valor:unknown){return db.query(`INSERT INTO preferencias_mapa_impacto
        (usuario_id, organizacion_id, proyecto_id, configuracion)
       SELECT u.id, u.organizacion_id, $3::uuid,
         jsonb_build_object($4::text, $5::jsonb)
       FROM usuarios u WHERE u.id=$1 AND u.organizacion_id=$2 AND u.activo
       ON CONFLICT (usuario_id, organizacion_id, proyecto_id)
       DO UPDATE SET configuracion=jsonb_set(
         COALESCE(preferencias_mapa_impacto.configuracion, '{}'::jsonb),
         ARRAY[$4::text], $5::jsonb, true
       ), actualizado_en=NOW()`,[usuario,org,proyectoId,tipo,JSON.stringify(valor)]);}
