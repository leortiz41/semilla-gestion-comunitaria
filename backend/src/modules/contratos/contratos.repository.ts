import type {Pool,PoolClient} from 'pg';
import type {Nodo,DatosContrato} from './contratos.domain.js';
type DB=Pick<Pool,'query'>;
export const auditar = async (cliente: import('pg').PoolClient, usuario: string, accion: string, tabla: string, id: string, valores: object) =>
  cliente.query(
    `INSERT INTO bitacora_auditoria(usuario_id,accion,nombre_entidad,entidad_id,valores_nuevos)
     VALUES($1,$2,$3,$4,$5::jsonb)`,
    [usuario,accion,tabla,id,JSON.stringify(valores)],
  );

export function organizacion(db:DB,org:string){return db.query('SELECT id,nombre,nombre_legal,pais,moneda FROM organizaciones WHERE id=$1 AND activo',[org]);}
export function proyectos(db:DB,org:string){return db.query(`SELECT p.id,p.nombre,p.comunidad_id AS "comunidadId" FROM proyectos p
         JOIN comunidades c ON c.id=p.comunidad_id WHERE c.organizacion_id=$1
         ORDER BY p.nombre,p.id`,[org]);}
export function proveedores(db:DB,org:string){return db.query(`SELECT id,nombre_comercial AS nombre,propietario,direccion
         FROM proveedores WHERE organizacion_id=$1 AND activo ORDER BY nombre_comercial`,[org]);}
export function personal(db:DB,org:string){return db.query(`SELECT pc.id,pc.proyecto_id AS "proyectoId",pc.valor_contrato::float8 AS "valorContrato",
                pe.primer_nombre||' '||pe.primer_apellido AS nombre,pc.cargo
         FROM personal_contratado pc JOIN proyectos p ON p.id=pc.proyecto_id
         JOIN comunidades c ON c.id=p.comunidad_id AND c.organizacion_id=$1
         JOIN personas pe ON pe.id=pc.persona_id ORDER BY pe.primer_nombre,pc.id`,[org]);}
export function plantillas(db:DB,org:string){return db.query(`SELECT id,nombre,contenido,version,actualizado_en AS "actualizadoEn"
       FROM plantillas_contrato WHERE organizacion_id=$1 AND activo
       ORDER BY nombre,id`,[org]);}
export function crearPlantilla(db:DB,org:string,nombre:string,contenido:Nodo,usuario:string){return db.query(`INSERT INTO plantillas_contrato(organizacion_id,nombre,contenido,creado_por_usuario_id)
       VALUES($1,$2,$3::jsonb,$4) RETURNING id,version`,[org,nombre.trim(),JSON.stringify(contenido),usuario]);}
export function editarPlantilla(db:DB,id:string,org:string,version:number,contenido:Nodo){return db.query(`UPDATE plantillas_contrato SET contenido=$4::jsonb,version=version+1,actualizado_en=NOW()
       WHERE id=$1 AND organizacion_id=$2 AND version=$3 AND activo RETURNING id,version`,[id,org,version,JSON.stringify(contenido)]);}
export function documentos(db:DB,org:string){return db.query(`SELECT cd.id,cd.titulo,cd.estado,cd.version,cd.proyecto_id AS "proyectoId",
         cd.proveedor_id AS "proveedorId",cd.personal_contratado_id AS "personalId",
         cd.plantilla_id AS "plantillaId",cd.contenido,
         cd.actualizado_en AS "actualizadoEn",p.nombre AS proyecto
       FROM contratos_documento cd JOIN proyectos p ON p.id=cd.proyecto_id
       JOIN comunidades c ON c.id=p.comunidad_id AND c.organizacion_id=cd.organizacion_id
       WHERE cd.organizacion_id=$1 ORDER BY cd.actualizado_en DESC LIMIT 200`,[org]);}
export function proyecto(db:DB,id:string,org:string){return db.query(`SELECT p.id FROM proyectos p JOIN comunidades c ON c.id=p.comunidad_id
       WHERE p.id=$1 AND c.organizacion_id=$2`,[id,org]);}
export function proveedor(db:DB,id:string,org:string){return db.query('SELECT id FROM proveedores WHERE id=$1 AND organizacion_id=$2 AND activo',[id,org]);}
export function trabajador(db:DB,id:string,proyectoId:string,org:string){return db.query('SELECT pc.id FROM personal_contratado pc JOIN proyectos p ON p.id=pc.proyecto_id JOIN comunidades c ON c.id=p.comunidad_id AND c.organizacion_id=$3 WHERE pc.id=$1 AND p.id=$2',[id,proyectoId,org]);}
export function plantilla(db:DB,id:string,org:string){return db.query('SELECT id FROM plantillas_contrato WHERE id=$1 AND organizacion_id=$2 AND activo',[id,org]);}
export function crearDocumento(db:DB,org:string,d:DatosContrato,usuario:string){return db.query(`INSERT INTO contratos_documento
        (organizacion_id,proyecto_id,proveedor_id,personal_contratado_id,plantilla_id,titulo,contenido,creado_por_usuario_id)
       VALUES($1,$2,$3,$4,$5,$6,$7::jsonb,$8) RETURNING id,version`,[org,d.proyectoId,d.proveedorId||null,d.personalId||null,d.plantillaId||null,d.titulo.trim(),JSON.stringify(d.contenido),usuario]);}
export function versionInicial(db:DB,id:string,contenido:Nodo,usuario:string){return db.query(`INSERT INTO contratos_documento_versiones(contrato_id,version,contenido,guardado_por_usuario_id)
       VALUES($1,1,$2::jsonb,$3)`,[id,JSON.stringify(contenido),usuario]);}
export function editarDocumento(db:DB,id:string,org:string,version:number,titulo:string,contenido:Nodo,usuario:string){return db.query(`UPDATE contratos_documento SET titulo=$4,contenido=$5::jsonb,version=version+1,
         actualizado_por_usuario_id=$6,actualizado_en=NOW()
       WHERE id=$1 AND organizacion_id=$2 AND version=$3 AND estado='BORRADOR'
       RETURNING id,version`,[id,org,version,titulo.trim(),JSON.stringify(contenido),usuario]);}
export function guardarVersion(db:DB,id:string,version:number,contenido:Nodo,usuario:string){return db.query(`INSERT INTO contratos_documento_versiones(contrato_id,version,contenido,guardado_por_usuario_id)
       VALUES($1,$2,$3::jsonb,$4)`,[id,version,JSON.stringify(contenido),usuario]);}
