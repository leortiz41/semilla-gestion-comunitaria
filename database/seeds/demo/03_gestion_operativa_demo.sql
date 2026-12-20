-- SEMILLA | Datos ficticios v1 | 03. Proveedores, contrataciones, avances y solicitudes de pago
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
  c_norte uuid;
  c_sur uuid;
  p_1 uuid;
  p_2 uuid;
  a_11 uuid;
  a_21 uuid;
  pr_1 uuid;
  pr_2 uuid;
  pc_1 uuid;
  pc_2 uuid;
  pe_1 uuid;
  pe_2 uuid;
  sp_1 uuid;
  sp_2 uuid;
  sp_3 uuid;
  sp_4 uuid;
  av_1 uuid;
  av_2 uuid;
  -- Opcional: indicar correo de la cuenta DEMO que recibirá avisos al aprobar en la aplicación.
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
  v_marca := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:marca-03') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  IF EXISTS (SELECT 1 FROM bitacora_auditoria WHERE id=v_marca) THEN
    IF NOT EXISTS (SELECT 1 FROM bitacora_auditoria WHERE id=v_marca
      AND accion='SEED_DEMO_SQL_03' AND entidad_id=v_org AND nombre_entidad='semilla_demo_seed') THEN
      RAISE EXCEPTION 'Colisión inesperada de marcador de carga. Detenido.';
    END IF;
    RAISE NOTICE 'Script 03 ya aplicado: se conserva toda edición posterior.';
    RETURN;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM bitacora_auditoria WHERE id=overlay(overlay(md5(v_org::text || ':semilla-demo-v1:marca-02') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid
    AND accion='SEED_DEMO_SQL_02' AND entidad_id=v_org AND nombre_entidad='semilla_demo_seed') THEN
    RAISE EXCEPTION 'Ejecuta primero el script 02.';
  END IF;
  c_norte := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:c_norte') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  c_sur := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:c_sur') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  p_1 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:p_1') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  p_2 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:p_2') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  a_11 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:a_11') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  a_21 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:a_21') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  pr_1 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:pr_1') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  pr_2 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:pr_2') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  pc_1 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:pc_1') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  pc_2 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:pc_2') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  pe_1 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:pe_1') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  pe_2 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:pe_2') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  sp_1 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:sp_1') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  sp_2 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:sp_2') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  sp_3 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:sp_3') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  sp_4 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:sp_4') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  av_1 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:av_1') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  av_2 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:av_2') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;

  IF (SELECT count(*) FROM proyectos p JOIN comunidades c ON c.id=p.comunidad_id
      WHERE c.organizacion_id=v_org AND c.activo AND p.estado IN ('PLANIFICADO','EN_EJECUCION')
        AND ((p.id=p_1 AND c.id=c_norte) OR (p.id=p_2 AND c.id=c_sur)))<>2 OR
     (SELECT count(*) FROM actividades_programadas WHERE
      ((id=a_11 AND proyecto_id=p_1) OR (id=a_21 AND proyecto_id=p_2)) AND estado='EN_PROCESO')<>2 THEN
    RAISE EXCEPTION 'Proyectos o actividades DEMO incompletos o modificados. No se insertarán operaciones.';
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

  -- La cuenta de los borradores debe coincidir con la asignación de la actividad.
  IF EXISTS(SELECT 1 FROM actividades_programadas WHERE id IN (a_11,a_21)
      AND responsable_asignado_usuario_id IS DISTINCT FROM v_actor) THEN
    RAISE EXCEPTION 'El usuario elegido no es el responsable de las actividades del script 02. Usa el mismo correo en v_actor_email.';
  END IF;
  INSERT INTO proveedores(id,organizacion_id,nombre_comercial,tipo,categoria,email,observaciones) VALUES
    (pr_1,v_org,'DEMO | Ferretería Horizonte','PROVEEDOR','Materiales de construcción','ferreteria-horizonte@example.invalid','Proveedor ficticio. Sin cuenta bancaria ni RTN.'),
    (pr_2,v_org,'DEMO | Mobiliario Colina','PROVEEDOR','Mobiliario y útiles','mobiliario-colina@example.invalid','Proveedor ficticio. Sin cuenta bancaria ni RTN.');
  INSERT INTO personas(id,primer_nombre,primer_apellido,ocupacion) VALUES
    (pe_1,'Andrés','Demo Alba','Albañil'),(pe_2,'Marina','Demo Valle','Carpintera');
  INSERT INTO personal_contratado(id,persona_id,proyecto_id,cargo,valor_contrato,tipo_contrato,fecha_inicio,fecha_fin) VALUES
    (pc_1,pe_1,p_1,'Albañil DEMO',30000,'Por obra',CURRENT_DATE,CURRENT_DATE+60),
    (pc_2,pe_2,p_2,'Carpintera DEMO',18000,'Por obra',CURRENT_DATE,CURRENT_DATE+45);

  -- Borradores: se adjuntan fotografías auténticamente de prueba desde la aplicación.
  INSERT INTO avances_proyecto(id,proyecto_id,actividad_id,responsable_usuario_id,fecha_avance,comentarios,cantidad_reportada,observaciones,estado_revision,clave_idempotencia) VALUES
    (av_1,p_1,a_11,v_actor,CURRENT_DATE,'DEMO | Evaluación simulada de una vivienda',1,'Borrador ficticio. Adjuntar evidencia de prueba antes de enviar.','BORRADOR',overlay(overlay(md5(v_org::text||':semilla-demo-v1:idem-av1') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid),
    (av_2,p_2,a_21,v_actor,CURRENT_DATE,'DEMO | Diagnóstico simulado del aula',1,'Borrador ficticio. Adjuntar evidencia de prueba antes de enviar.','BORRADOR',overlay(overlay(md5(v_org::text||':semilla-demo-v1:idem-av2') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid);

  -- No aprobar por SQL. La aprobación por UI prueba presupuesto, permisos, auditoría y Telegram.
  INSERT INTO solicitudes_pago(id,proyecto_id,proveedor_id,personal_contratado_id,concepto,valor_solicitado,solicitado_por_usuario_id,observaciones) VALUES
    (sp_1,p_1,pr_1,NULL,'DEMO | Compra de cemento, bloque y láminas',42000,v_actor,'Simulación. No realizar transferencias reales.'),
    (sp_2,p_1,NULL,pc_1,'DEMO | Anticipo de mano de obra',12000,v_actor,'Simulación. No realizar transferencias reales.'),
    (sp_3,p_2,pr_2,NULL,'DEMO | Compra de mobiliario para 30 puestos',27000,v_actor,'Simulación. No realizar transferencias reales.'),
    (sp_4,p_2,NULL,pc_2,'DEMO | Anticipo de carpintería',8000,v_actor,'Simulación. No realizar transferencias reales.');

  -- Marca transaccional: no representa una acción realizada por un usuario.
  INSERT INTO bitacora_auditoria(id,accion,nombre_entidad,entidad_id,valores_nuevos)
  VALUES (v_marca,'SEED_DEMO_SQL_03','semilla_demo_seed',v_org,
          jsonb_build_object('organizacionId',v_org,'origen','SQL_DEMO_FICTICIO','version',1,'paso',3));
  RAISE NOTICE 'Script 03 aplicado a Demo Organización correctamente.';
END
$seed$;
COMMIT;
