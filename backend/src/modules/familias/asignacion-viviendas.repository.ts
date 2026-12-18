import {nombreFamiliaSQL,unionReferenteSQL} from './identificacion-familia.repository.js';
import type {Pool} from 'pg';
type DB=Pick<Pool,'query'>;
export function familias(db:DB,org:string){return db.query(`SELECT f.id, ${nombreFamiliaSQL} AS nombre, c.nombre AS comunidad, f.comunidad_id AS "comunidadId"
         FROM familias f JOIN comunidades c ON c.id=f.comunidad_id ${unionReferenteSQL}
         WHERE c.organizacion_id=$1 AND f.activo ORDER BY c.nombre,nombre,f.id`,[org]);}
export function brigadas(db:DB,org:string){return db.query(`SELECT b.id,b.lider,d.nombre AS donante,d.id AS "donanteId"
         FROM brigadas_donantes b JOIN donantes d ON d.id=b.donante_id
         WHERE d.organizacion_id=$1 AND d.activo AND b.activo
         ORDER BY d.nombre,b.lider,b.id`,[org]);}
export function proyectos(db:DB,org:string){return db.query(`SELECT p.id,p.nombre,p.comunidad_id AS "comunidadId"
         FROM proyectos p JOIN comunidades c ON c.id=p.comunidad_id
         WHERE c.organizacion_id=$1 AND p.estado <> 'CANCELADO' AND lower(p.tipo)='vivienda'
         ORDER BY p.nombre,p.id`,[org]);}
export function cuentas(db:DB,org:string){return db.query(`SELECT u.id,u.email FROM usuarios u WHERE u.organizacion_id=$1 AND u.activo
          AND EXISTS (SELECT 1 FROM usuarios_roles ur JOIN roles r ON r.id=ur.rol_id
                      WHERE ur.usuario_id=u.id AND r.nombre='DONANTE' AND r.activo)
         ORDER BY u.email,u.id`,[org]);}
export function bloquearFamilia(db:DB,familiaId:string,org:string){return db.query(`SELECT f.id,f.comunidad_id AS comunidad FROM familias f JOIN comunidades c ON c.id=f.comunidad_id
       WHERE f.id=$1 AND f.activo AND c.organizacion_id=$2 AND c.activo FOR UPDATE OF f`,[familiaId,org]);}
export function bloquearBrigada(db:DB,brigadaId:string,org:string){return db.query(`SELECT b.id,d.id AS donante_id FROM brigadas_donantes b JOIN donantes d ON d.id=b.donante_id
       WHERE b.id=$1 AND b.activo AND d.activo AND d.organizacion_id=$2 FOR UPDATE OF b`,[brigadaId,org]);}
export function consultarCuenta(db:DB,cuentaId:string,org:string){return db.query(`SELECT u.id FROM usuarios u WHERE u.id=$1 AND u.organizacion_id=$2 AND u.activo
       AND EXISTS(SELECT 1 FROM usuarios_roles ur JOIN roles r ON r.id=ur.rol_id
                  WHERE ur.usuario_id=u.id AND r.nombre='DONANTE' AND r.activo)`,[cuentaId,org]);}
export function crearProyecto(db:DB,comunidad:string,nombre:string,fechaInicio:string){return db.query(`INSERT INTO proyectos(comunidad_id,nombre,tipo,estado,fecha_inicio,descripcion)
         VALUES($1,$2,'vivienda','PLANIFICADO',$3,'Proyecto habitacional vinculado a expediente familiar.')
         RETURNING id`,[comunidad,nombre,fechaInicio]);}
export function bloquearProyecto(db:DB,proyectoId:string,comunidad:string,org:string){return db.query(`SELECT p.id FROM proyectos p JOIN comunidades c ON c.id=p.comunidad_id
         WHERE p.id=$1 AND p.comunidad_id=$2 AND c.organizacion_id=$3 AND p.estado<>'CANCELADO' AND lower(p.tipo)='vivienda'
         FOR UPDATE OF p`,[proyectoId,comunidad,org]);}
export function crearPerfil(db:DB,familiaId:string,destino:string,numeroIntegrantes:number,nivelRiesgo:string,habitaciones:number){return db.query(`INSERT INTO perfiles_familia(familia_id,proyecto_id,numero_integrantes,nivel_riesgo,numero_habitaciones)
       VALUES($1,$2,$3,$4,$5)
       ON CONFLICT (familia_id,proyecto_id) DO NOTHING RETURNING id`,[familiaId,destino,numeroIntegrantes,nivelRiesgo,habitaciones]);}
export function vincularBrigada(db:DB,brigadaId:string,destino:string){return db.query(`INSERT INTO brigadas_donantes_proyectos(brigada_id,proyecto_id)
       VALUES($1,$2) ON CONFLICT DO NOTHING`,[brigadaId,destino]);}
export function vincularDonante(db:DB,destino:string,donanteId:string){return db.query(`INSERT INTO proyectos_fichas_donantes(proyecto_id,donante_id)
       VALUES($1,$2) ON CONFLICT DO NOTHING`,[destino,donanteId]);}
export function asignarBrigada(db:DB,perfilId:string,brigadaId:string,usuario:string){return db.query(`INSERT INTO asignaciones_familias_brigadas(perfil_id,brigada_id,asignado_por_usuario_id)
       VALUES($1,$2,$3)`,[perfilId,brigadaId,usuario]);}
export function vincularCuenta(db:DB,cuentaId:string,brigadaId:string,usuario:string){return db.query(`INSERT INTO cuentas_brigadas_donantes(usuario_id,brigada_id,asignado_por_usuario_id)
       VALUES($1,$2,$3) ON CONFLICT DO NOTHING`,[cuentaId,brigadaId,usuario]);}
export function sincronizarAccesos(db:DB,brigadaId:string,org:string){return db.query(`INSERT INTO proyectos_donantes(usuario_id,proyecto_id)
       SELECT cbd.usuario_id,bp.proyecto_id
       FROM cuentas_brigadas_donantes cbd
       JOIN usuarios u ON u.id=cbd.usuario_id AND u.organizacion_id=$2 AND u.activo
       JOIN brigadas_donantes_proyectos bp ON bp.brigada_id=cbd.brigada_id
       JOIN proyectos p ON p.id=bp.proyecto_id
       JOIN comunidades c ON c.id=p.comunidad_id AND c.organizacion_id=$2
       WHERE cbd.brigada_id=$1
         AND EXISTS (SELECT 1 FROM usuarios_roles ur JOIN roles r ON r.id=ur.rol_id
                     WHERE ur.usuario_id=u.id AND r.nombre='DONANTE' AND r.activo)
       ON CONFLICT DO NOTHING`,[brigadaId,org]);}
export function auditar(db:DB,usuario:string,perfilId:string,datos:unknown){return db.query(`INSERT INTO bitacora_auditoria(usuario_id,accion,nombre_entidad,entidad_id,valores_nuevos)
       VALUES($1,'ASIGNACION_VIVIENDA','perfiles_familia',$2,$3::jsonb)`,[usuario,perfilId,JSON.stringify(datos)]);}
