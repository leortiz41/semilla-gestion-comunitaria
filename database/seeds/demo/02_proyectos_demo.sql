-- SEMILLA | Datos ficticios v1 | 02. Proyectos, donantes, brigadas, actividades y evaluaciones
-- Ejecutar íntegro en Neon. No es una migración de esquema.
-- Si el slug real difiere, ajustar únicamente v_slug después de verificar el nombre.
-- No se crean cuentas, ni documentos, ni notificaciones. No se sobrescriben datos.
BEGIN;
SET LOCAL search_path = public, pg_catalog;
SET LOCAL lock_timeout = '10s';
SET LOCAL statement_timeout = '60s';

DO $seed$
DECLARE
  v_slug constant text := 'demo-organizacion';
  v_org uuid;
  v_marca uuid;
  z_norte uuid;
  z_sur uuid;
  c_norte uuid;
  c_sur uuid;
  f_1 uuid;
  f_2 uuid;
  f_3 uuid;
  p_1 uuid;
  p_2 uuid;
  d_1 uuid;
  d_2 uuid;
  b_1 uuid;
  b_2 uuid;
  a_11 uuid;
  a_12 uuid;
  a_13 uuid;
  a_21 uuid;
  a_22 uuid;
  a_23 uuid;
  pf_1 uuid;
  pf_2 uuid;
  pf_3 uuid;
  -- Opcional: correo exacto de una cuenta DEMO habilitada de CAMPO/COORDINADOR/ADMINISTRADOR.
  v_actor_email constant text := '';
  v_actor uuid;
BEGIN
  SELECT id INTO v_org FROM organizaciones
   WHERE slug=v_slug AND activo AND moneda='HNL'
     AND lower(btrim(nombre)) IN ('demo organizacion','demo organización')
   FOR UPDATE;
  IF v_org IS NULL THEN
    RAISE EXCEPTION 'No existe una Demo Organización activa en HNL con el slug indicado. No se insertó nada.';
  END IF;
  -- Serializar los tres scripts por tenant; no bloquear otros tenants.
  PERFORM pg_advisory_xact_lock(hashtextextended('semilla-demo-v1:'||v_org::text,0));
  v_marca := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:marca-02') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  IF EXISTS (SELECT 1 FROM bitacora_auditoria WHERE id=v_marca) THEN
    IF NOT EXISTS (SELECT 1 FROM bitacora_auditoria WHERE id=v_marca
      AND accion='SEED_DEMO_SQL_02' AND entidad_id=v_org AND nombre_entidad='semilla_demo_seed') THEN
      RAISE EXCEPTION 'Colisión inesperada de marcador de carga. Detenido.';
    END IF;
    RAISE NOTICE 'Script 02 ya aplicado: se conserva toda edición posterior.';
    RETURN;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM bitacora_auditoria WHERE id=overlay(overlay(md5(v_org::text || ':semilla-demo-v1:marca-01') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid
    AND accion='SEED_DEMO_SQL_01' AND entidad_id=v_org AND nombre_entidad='semilla_demo_seed') THEN
    RAISE EXCEPTION 'Ejecuta primero el script 01.';
  END IF;
  z_norte := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:z_norte') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  z_sur := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:z_sur') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  c_norte := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:c_norte') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  c_sur := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:c_sur') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  f_1 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:f_1') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  f_2 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:f_2') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  f_3 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:f_3') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  p_1 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:p_1') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  p_2 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:p_2') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  d_1 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:d_1') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  d_2 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:d_2') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  b_1 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:b_1') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  b_2 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:b_2') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  a_11 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:a_11') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  a_12 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:a_12') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  a_13 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:a_13') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  a_21 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:a_21') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  a_22 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:a_22') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  a_23 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:a_23') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  pf_1 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:pf_1') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  pf_2 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:pf_2') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  pf_3 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:pf_3') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;

  -- No reutilizar IDs huérfanos ni relaciones movidas a otro tenant.
  IF (SELECT count(*) FROM comunidades WHERE organizacion_id=v_org AND activo AND
      ((id=c_norte AND zona_id=z_norte) OR (id=c_sur AND zona_id=z_sur)))<>2 OR
     (SELECT count(*) FROM familias WHERE activo AND
      ((id IN (f_1,f_2) AND comunidad_id=c_norte) OR (id=f_3 AND comunidad_id=c_sur)))<>3 OR
     (SELECT count(*) FROM zonas WHERE id IN (z_norte,z_sur) AND organizacion_id=v_org AND activo)<>2 THEN
    RAISE EXCEPTION 'Territorio DEMO incompleto o modificado. No se crearán vínculos.';
  END IF;

  SELECT u.id INTO v_actor
    FROM usuarios u
   WHERE u.organizacion_id=v_org AND u.activo AND NOT u.debe_cambiar_contrasena
     AND (v_actor_email='' OR lower(u.email)=lower(v_actor_email))
     AND EXISTS (SELECT 1 FROM usuarios_roles ur JOIN roles r ON r.id=ur.rol_id
                 WHERE ur.usuario_id=u.id AND r.activo AND r.nombre IN ('CAMPO','COORDINADOR','ADMINISTRADOR'))
     AND NOT EXISTS (SELECT 1 FROM usuarios_roles ur JOIN roles r ON r.id=ur.rol_id
                 WHERE ur.usuario_id=u.id AND r.activo AND r.nombre IN ('DONANTE','SUPERADMINISTRADOR'))
     AND (SELECT count(DISTINCT p.codigo) FROM usuarios_roles ur JOIN roles r ON r.id=ur.rol_id AND r.activo
          JOIN roles_permisos rp ON rp.rol_id=r.id JOIN permisos p ON p.id=rp.permiso_id
          WHERE ur.usuario_id=u.id AND p.codigo IN ('actividades.avance.gestionar', 'pagos.ver', 'proyectos.ver')
          AND NOT EXISTS (SELECT 1 FROM usuarios_permisos_restringidos x WHERE x.usuario_id=u.id
                          AND x.organizacion_id=v_org AND x.permiso_id=p.id)
          AND NOT EXISTS (SELECT 1 FROM organizaciones_roles_permisos_restringidos x WHERE x.organizacion_id=v_org
                          AND x.rol_id=r.id AND x.permiso_id=p.id))=3
   ORDER BY CASE WHEN EXISTS (SELECT 1 FROM usuarios_roles ur JOIN roles r ON r.id=ur.rol_id
                    WHERE ur.usuario_id=u.id AND r.activo AND r.nombre='CAMPO') THEN 0 ELSE 1 END,u.email,u.id
   LIMIT 1 FOR SHARE OF u;
  IF v_actor IS NULL THEN RAISE EXCEPTION 'No hay usuario operativo DEMO con los permisos requeridos. Habilita una cuenta desde SEMILLA.'; END IF;

  INSERT INTO proyectos(id,comunidad_id,nombre,tipo,estado,presupuesto_asignado,gastos_administrativos,fecha_inicio,fecha_fin,descripcion) VALUES
    (p_1,c_norte,'DEMO | Viviendas dignas Agua Clara','vivienda','EN_EJECUCION',180000,10000,CURRENT_DATE-30,CURRENT_DATE+90,'Proyecto ficticio: mejoramiento de dos viviendas. No representa una intervención real.'),
    (p_2,c_sur,'DEMO | Aula y aprendizaje Colina Verde','EDUCACION_FORMAL','EN_EJECUCION',95000,5000,CURRENT_DATE-15,CURRENT_DATE+75,'Proyecto ficticio: acondicionar un aula para 30 estudiantes.');

  INSERT INTO donantes(id,organizacion_id,nombre,correo) VALUES
    (d_1,v_org,'DEMO | Fundación Horizonte','fundacion-horizonte@example.invalid'),
    (d_2,v_org,'DEMO | Aliados del Aprendizaje','aliados-aprendizaje@example.invalid');
  INSERT INTO brigadas_donantes(id,donante_id,proyecto_id,comunidad_id,zona_id,lider,miembros,fecha_llegada,fecha_salida,lista_actividades,lista_contrataciones,observaciones) VALUES
    (b_1,d_1,p_1,c_norte,z_norte,'Equipo ficticio Alba',8,CURRENT_DATE+5,CURRENT_DATE+12,ARRAY['Mejoras de vivienda'],ARRAY['Albañilería'],'Brigada ficticia DEMO'),
    (b_2,d_2,p_2,c_sur,z_sur,'Equipo ficticio Valle',6,CURRENT_DATE+10,CURRENT_DATE+17,ARRAY['Equipar aula'],ARRAY['Carpintería'],'Brigada ficticia DEMO');
  INSERT INTO brigadas_donantes_comunidades(brigada_id,comunidad_id) VALUES (b_1,c_norte),(b_2,c_sur);
  INSERT INTO proyectos_fichas_donantes(proyecto_id,donante_id) VALUES (p_1,d_1),(p_2,d_2);
  INSERT INTO brigadas_donantes_proyectos(brigada_id,proyecto_id) VALUES (b_1,p_1),(b_2,p_2);
  INSERT INTO brigadas_recursos_proyecto(brigada_id,proyecto_id,monto_comprometido,monto_recibido,voluntarios_previstos,materiales_comprometidos,observaciones) VALUES
    (b_1,p_1,150000,0,8,'Cemento, bloque y láminas','Compromiso ficticio; no se registra recepción real'),
    (b_2,p_2,80000,0,6,'Mobiliario y material didáctico','Compromiso ficticio; no se registra recepción real');

  INSERT INTO actividades_programadas(id,proyecto_id,nombre,descripcion,fecha_inicio,fecha_fin,estado,responsable_asignado_usuario_id,meta_cantidad,unidad_medida,presupuesto_estimado,peso_resultado) VALUES
    (a_11,p_1,'DEMO | Evaluación y preparación','Revisar dos terrenos',CURRENT_DATE-15,CURRENT_DATE+10,'EN_PROCESO',v_actor,2,'viviendas',15000,20),
    (a_12,p_1,'DEMO | Obra gris','Mejorar estructura de dos viviendas',CURRENT_DATE+11,CURRENT_DATE+55,'PLANIFICADA',v_actor,2,'viviendas',120000,60),
    (a_13,p_1,'DEMO | Terminaciones y entrega','Acabados de dos viviendas',CURRENT_DATE+56,CURRENT_DATE+90,'PLANIFICADA',v_actor,2,'viviendas',35000,20),
    (a_21,p_2,'DEMO | Diagnóstico del aula','Revisar un aula',CURRENT_DATE-10,CURRENT_DATE+8,'EN_PROCESO',v_actor,1,'aula',10000,20),
    (a_22,p_2,'DEMO | Acondicionamiento','Equipar 30 puestos',CURRENT_DATE+9,CURRENT_DATE+45,'PLANIFICADA',v_actor,30,'puestos',60000,60),
    (a_23,p_2,'DEMO | Taller de aprendizaje','Atender 30 estudiantes',CURRENT_DATE+46,CURRENT_DATE+75,'PLANIFICADA',v_actor,30,'estudiantes',20000,20);
  INSERT INTO brigadas_actividades_proyecto(brigada_id,proyecto_id,actividad_id) VALUES
    (b_1,p_1,a_12),(b_1,p_1,a_13),(b_2,p_2,a_22),(b_2,p_2,a_23);

  INSERT INTO perfiles_familia(id,familia_id,proyecto_id,numero_integrantes,nivel_riesgo,numero_habitaciones,area_util_construccion,tipo_vivienda,ingreso_mensual,observaciones,condicion_terreno,tiene_electricidad,tiene_agua,tiene_pila,tiene_fosa,fuente_ingresos,responsable_registro_usuario_id) VALUES
    (pf_1,f_1,p_1,3,'ALTO',1,30,'Madera',6500,'Evaluación ficticia DEMO. Pendiente de revisión.','Propio',true,true,false,false,'Comercio y jornales',v_actor),
    (pf_2,f_2,p_1,3,'ALTO',2,36,'Adobe',7200,'Evaluación ficticia DEMO. Pendiente de revisión.','Propio',true,false,false,false,'Agricultura y construcción',v_actor),
    (pf_3,f_3,p_2,3,'MEDIO',2,42,'Bloque',8400,'Evaluación ficticia DEMO. Pendiente de revisión.','Propio',true,true,true,true,'Comercio y agricultura',v_actor);
  INSERT INTO asignaciones_familias_brigadas(perfil_id,brigada_id,asignado_por_usuario_id) VALUES
    (pf_1,b_1,v_actor),(pf_2,b_1,v_actor),(pf_3,b_2,v_actor);

  -- Marca transaccional: no representa una acción realizada por un usuario.
  INSERT INTO bitacora_auditoria(id,accion,nombre_entidad,entidad_id,valores_nuevos)
  VALUES (v_marca,'SEED_DEMO_SQL_02','semilla_demo_seed',v_org,
          jsonb_build_object('organizacionId',v_org,'origen','SQL_DEMO_FICTICIO','version',1,'paso',2));
  RAISE NOTICE 'Script 02 aplicado a Demo Organización correctamente.';
END
$seed$;
COMMIT;
