import type { Pool,PoolClient } from 'pg';
export type DatosContratacion={proyectoId:string;primerNombre:string;primerApellido:string;cargo:string;tipoContrato:string;valorContrato:number};
export async function consultarOpciones(db:Pick<Pool,'query'>,organizacionId:string){
  const [proyectos,proveedores,personal]=await Promise.all([
   db.query(`SELECT p.id,p.nombre,p.presupuesto_asignado::float8 AS presupuesto
     FROM proyectos p JOIN comunidades c ON c.id=p.comunidad_id
     WHERE c.organizacion_id=$1 AND p.estado NOT IN ('CANCELADO','FINALIZADO')
     ORDER BY p.nombre`,[organizacionId]),
   db.query(`SELECT id,nombre_comercial AS nombre FROM proveedores
     WHERE organizacion_id=$1 AND activo ORDER BY nombre_comercial`,[organizacionId]),
   db.query(`SELECT pc.id,pc.proyecto_id AS "proyectoId",pc.cargo,
     pe.primer_nombre||' '||pe.primer_apellido AS nombre,pc.valor_contrato::float8 AS valor
     FROM personal_contratado pc JOIN proyectos p ON p.id=pc.proyecto_id
     JOIN comunidades c ON c.id=p.comunidad_id AND c.organizacion_id=$1
     JOIN personas pe ON pe.id=pc.persona_id WHERE pc.estado='ACTIVO'
     ORDER BY pe.primer_nombre,pe.primer_apellido`,[organizacionId]),
  ]);

 return {proyectos:proyectos.rows,proveedores:proveedores.rows,personal:personal.rows};
}
export function bloquearProyectoContratacion(db:PoolClient,proyectoId:string,organizacionId:string){
 return db.query(`SELECT p.id FROM proyectos p JOIN comunidades c ON c.id=p.comunidad_id
 WHERE p.id=$1 AND c.organizacion_id=$2 AND p.estado NOT IN ('CANCELADO','FINALIZADO') FOR UPDATE OF p`,[proyectoId,organizacionId]);
}
export async function insertarPersona(db:PoolClient,d:DatosContratacion){
 const {rows}=await db.query(`INSERT INTO personas(primer_nombre,primer_apellido) VALUES($1,$2) RETURNING id`,[d.primerNombre.trim(),d.primerApellido.trim()]);
 return rows[0].id as string;
}
export async function insertarContrato(db:PoolClient,personaId:string,d:DatosContratacion){
 const {rows}=await db.query(`INSERT INTO personal_contratado(persona_id,proyecto_id,cargo,valor_contrato,tipo_contrato)
 VALUES($1,$2,$3,$4,$5) RETURNING id`,[personaId,d.proyectoId,d.cargo.trim(),d.valorContrato,d.tipoContrato.trim()]);
 return rows[0].id as string;
}
export function auditarContrato(db:PoolClient,usuarioId:string,id:string,d:DatosContratacion){
 return db.query(`INSERT INTO bitacora_auditoria(usuario_id,accion,nombre_entidad,entidad_id,valores_nuevos)
 VALUES($1,'CREAR_CONTRATO','personal_contratado',$2,$3::jsonb)`,[usuarioId,id,JSON.stringify({proyectoId:d.proyectoId,valorContrato:d.valorContrato})]);
}
