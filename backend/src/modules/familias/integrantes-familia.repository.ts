import type {Pool} from 'pg';
import type {datosIntegrante} from './integrantes-familia.domain.js';
type DB=Pick<Pool,'query'>;
type Datos=ReturnType<typeof datosIntegrante>;
export function consultarIntegrantes(db:DB,familiaId:string,org:string){return db.query(`SELECT mf.id, mf.persona_id AS "personaId", p.primer_nombre AS "primerNombre",
         p.segundo_nombre AS "segundoNombre", p.primer_apellido AS "primerApellido",
         p.segundo_apellido AS "segundoApellido", p.fecha_nacimiento::text AS "fechaNacimiento",
         p.ocupacion, p.telefono, p.estado_civil AS "estadoCivil", mf.referente_tipo AS "referenteTipo", mf.es_jefe_hogar AS "esJefeHogar", mf.parentesco_id AS "parentescoId",
         par.nombre AS parentesco, mf.fecha_ingreso::text AS "fechaIngreso",
         mf.fecha_salida::text AS "fechaSalida",
         mf.asiste_escuela AS "asisteEscuela", mf.grado_estudio_id AS "gradoEstudioId",
         ge.nombre AS "gradoEstudio", ge.nivel AS "nivelEstudio"
       FROM miembros_familia mf
       JOIN familias f ON f.id=mf.familia_id
       JOIN comunidades c ON c.id=f.comunidad_id AND c.organizacion_id=$2
       JOIN personas p ON p.id=mf.persona_id
       LEFT JOIN parentescos par ON par.id=mf.parentesco_id
       LEFT JOIN grados_estudio ge ON ge.id=mf.grado_estudio_id AND (ge.organizacion_id IS NULL OR ge.organizacion_id=c.organizacion_id)
       WHERE mf.familia_id=$1
       ORDER BY mf.fecha_salida NULLS FIRST, mf.es_jefe_hogar DESC, p.primer_nombre, mf.id`,[familiaId,org]);}
export function consultarParentescos(db:DB){return db.query('SELECT id,nombre FROM parentescos WHERE activo ORDER BY nombre');}
export function consultarGrados(db:DB,org:string){return db.query(`SELECT id,nombre,nivel,organizacion_id AS "organizacionId"
       FROM grados_estudio WHERE activo AND (organizacion_id IS NULL OR organizacion_id=$1)
       ORDER BY nivel,nombre,id`,[org]);}
export function insertarGrado(db:DB,org:string,nombre:string,nivel:string){return db.query(`INSERT INTO grados_estudio(organizacion_id,nombre,nivel) VALUES($1,$2,$3)
       ON CONFLICT DO NOTHING RETURNING id,nombre,nivel`,[org,nombre,nivel]);}
export function bloquearFamilia(db:DB,familiaId:string,org:string){return db.query(`SELECT f.id FROM familias f JOIN comunidades c ON c.id=f.comunidad_id
       WHERE f.id=$1 AND c.organizacion_id=$2 AND f.activo FOR UPDATE OF f`,[familiaId,org]);}
export function validarParentesco(db:DB,d:Datos){return db.query('SELECT 1 FROM parentescos WHERE id=$1 AND activo',[d.parentescoId]);}
export function validarGrado(db:DB,d:Datos,org:string){return db.query('SELECT 1 FROM grados_estudio WHERE id=$1 AND activo AND (organizacion_id IS NULL OR organizacion_id=$2)',[d.gradoEstudioId,org]);}
export function insertarPersona(db:DB,d:Datos){return db.query(`INSERT INTO personas (primer_nombre,segundo_nombre,primer_apellido,segundo_apellido,
                             fecha_nacimiento,ocupacion,telefono,estado_civil)
       VALUES($1,NULLIF($2,''),$3,NULLIF($4,''),$5::date,NULLIF($6,''),NULLIF($7,''),NULLIF($8,''))
       RETURNING id`,[d.primerNombre,d.segundoNombre,d.primerApellido,d.segundoApellido,d.fechaNacimiento,d.ocupacion,d.telefono,d.estadoCivil]);}
export function quitarJefatura(db:DB,familiaId:string){return db.query('UPDATE miembros_familia SET es_jefe_hogar=FALSE,actualizado_en=NOW() WHERE familia_id=$1',[familiaId]);}
export function insertarMiembro(db:DB,familiaId:string,personaId:string,d:Datos){return db.query(`INSERT INTO miembros_familia(familia_id,persona_id,parentesco_id,es_jefe_hogar,asiste_escuela,grado_estudio_id)
       VALUES($1,$2,$3,$4,$5,$6) RETURNING id`,[familiaId,personaId,d.parentescoId,d.esJefeHogar,d.asisteEscuela,d.gradoEstudioId]);}
export function bloquearMiembro(db:DB,miembroId:string,familiaId:string,org:string){return db.query(`SELECT mf.persona_id AS "personaId" FROM miembros_familia mf
       JOIN familias f ON f.id=mf.familia_id AND f.activo
       JOIN comunidades c ON c.id=f.comunidad_id AND c.organizacion_id=$3
       WHERE mf.id=$1 AND mf.familia_id=$2 AND mf.fecha_salida IS NULL
       FOR UPDATE OF mf`,[miembroId,familiaId,org]);}
export function validarParentescoEdicion(db:DB,d:Datos){return db.query('SELECT id FROM parentescos WHERE id=$1 AND activo',[d.parentescoId]);}
export function validarGradoEdicion(db:DB,d:Datos,org:string){return db.query('SELECT id FROM grados_estudio WHERE id=$1 AND activo AND (organizacion_id IS NULL OR organizacion_id=$2)',[d.gradoEstudioId,org]);}
export function actualizarPersona(db:DB,personaId:string,d:Datos){return db.query(`UPDATE personas SET primer_nombre=$2,segundo_nombre=NULLIF($3,''),primer_apellido=$4,
         segundo_apellido=NULLIF($5,''),fecha_nacimiento=$6::date,ocupacion=NULLIF($7,''),telefono=CASE WHEN $8::text IS NULL THEN telefono ELSE NULLIF($8,'') END,estado_civil=CASE WHEN $9::text IS NULL THEN estado_civil ELSE NULLIF($9,'') END,actualizado_en=NOW()
       WHERE id=$1`,[personaId,d.primerNombre,d.segundoNombre,d.primerApellido,d.segundoApellido,d.fechaNacimiento,d.ocupacion,d.telefono,d.estadoCivil]);}
export function quitarJefaturaEdicion(db:DB,familiaId:string){return db.query('UPDATE miembros_familia SET es_jefe_hogar=FALSE,actualizado_en=NOW() WHERE familia_id=$1',[familiaId]);}
export function actualizarMiembro(db:DB,miembroId:string,d:Datos){return db.query(`UPDATE miembros_familia SET parentesco_id=$2,es_jefe_hogar=$3,
        asiste_escuela=$4,grado_estudio_id=$5,actualizado_en=NOW() WHERE id=$1`,[miembroId,d.parentescoId,d.esJefeHogar,d.asisteEscuela,d.gradoEstudioId]);}
export function registrarSalida(db:DB,miembroId:string,familiaId:string,org:string){return db.query(`UPDATE miembros_familia mf SET fecha_salida=CURRENT_DATE,es_jefe_hogar=FALSE,actualizado_en=NOW()
       FROM familias f JOIN comunidades c ON c.id=f.comunidad_id
       WHERE mf.id=$1 AND mf.familia_id=$2 AND f.id=mf.familia_id
         AND c.organizacion_id=$3 AND mf.fecha_salida IS NULL`,[miembroId,familiaId,org]);}
