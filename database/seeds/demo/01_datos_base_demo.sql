-- SEMILLA | Datos ficticios v1 | 01. Territorio, diagnóstico, familias e integrantes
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
  cap_1 uuid;
  cap_2 uuid;
  vision_1 uuid;
  vision_2 uuid;
  v_hijo uuid;
  v_conyuge uuid;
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
  v_marca := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:marca-01') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  IF EXISTS (SELECT 1 FROM bitacora_auditoria WHERE id=v_marca) THEN
    IF NOT EXISTS (SELECT 1 FROM bitacora_auditoria WHERE id=v_marca
      AND accion='SEED_DEMO_SQL_01' AND entidad_id=v_org AND nombre_entidad='semilla_demo_seed') THEN
      RAISE EXCEPTION 'Colisión inesperada de marcador de carga. Detenido.';
    END IF;
    RAISE NOTICE 'Script 01 ya aplicado: se conserva toda edición posterior.';
    RETURN;
  END IF;
  z_norte := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:z_norte') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  z_sur := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:z_sur') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  c_norte := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:c_norte') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  c_sur := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:c_sur') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  f_1 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:f_1') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  f_2 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:f_2') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  f_3 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:f_3') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  cap_1 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:cap_1') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  cap_2 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:cap_2') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  vision_1 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:vision_1') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;
  vision_2 := overlay(overlay(md5(v_org::text || ':semilla-demo-v1:vision_2') placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid;

  SELECT id INTO STRICT v_hijo FROM parentescos WHERE nombre='Hijo/a' AND activo;
  SELECT id INTO STRICT v_conyuge FROM parentescos WHERE nombre='Cónyuge' AND activo;

  INSERT INTO zonas(id,organizacion_id,nombre,descripcion) VALUES
    (z_norte,v_org,'DEMO | Zona Agua Clara','Zona ficticia de demostración'),
    (z_sur,v_org,'DEMO | Zona Colina Verde','Zona ficticia de demostración');

  INSERT INTO comunidades(id,organizacion_id,zona_id,nombre,municipio,departamento,localidad) VALUES
    (c_norte,v_org,z_norte,'DEMO | Agua Clara','Santa Cruz de Yojoa','Cortés','Sector ficticio Agua Clara'),
    (c_sur,v_org,z_sur,'DEMO | Colina Verde','Santa Cruz de Yojoa','Cortés','Sector ficticio Colina Verde');

  INSERT INTO diagnosticos_comunitarios(comunidad_id,organizacion_id,poblacion_aproximada,viviendas_aproximadas,viviendas_intervencion,tipos_vivienda)
  VALUES (c_norte,v_org,220,55,2,E'Adobe\nMadera\nBloque'),(c_sur,v_org,180,42,1,E'Bloque\nMadera');

  INSERT INTO visiones_desarrollo_comunitarias(id,comunidad_id,organizacion_id,area,situacion_actual,prioridad,meta_desarrollo)
  VALUES (vision_1,c_norte,v_org,'INFRAESTRUCTURA','Dos hogares ficticios requieren mejoras habitacionales.','ALTA','Mejorar dos viviendas de demostración.'),
         (vision_2,c_sur,v_org,'EDUCACION_FORMAL','El aula comunitaria ficticia necesita equipamiento.','MEDIA','Acondicionar un aula y beneficiar a 30 estudiantes ficticios.');
  INSERT INTO metas_vision_desarrollo(vision_id,organizacion_id,descripcion,orden) VALUES
    (vision_1,v_org,'Mejorar dos viviendas',0),(vision_2,v_org,'Acondicionar un aula',0),
    (vision_2,v_org,'Atender a 30 estudiantes',1);

  INSERT INTO capacidades_comunitarias(id,comunidad_id,organizacion_id,revision,observaciones_organizaciones,potencial_productivo) VALUES
    (cap_1,c_norte,v_org,1,'Patronato y comité de agua ficticios.','Huertos y producción agrícola de demostración.'),
    (cap_2,c_sur,v_org,1,'Comité educativo ficticio.','Talleres comunitarios de demostración.');
  INSERT INTO elementos_capacidad(capacidad_id,organizacion_id,tipo,nombre) VALUES
    (cap_1,v_org,'organizacion','Patronato DEMO'),(cap_1,v_org,'actividad_productiva','Agricultura'),
    (cap_1,v_org,'producto_servicio','Hortalizas'),(cap_2,v_org,'organizacion','Comité educativo DEMO'),
    (cap_2,v_org,'actividad_productiva','Artesanía');

  INSERT INTO familias(id,comunidad_id,numero_casa,nombre_referencia,direccion_referencia) VALUES
    (f_1,c_norte,'DEMO-001','Familia ficticia Rivera Alba','Sector ficticio, casa DEMO-001'),
    (f_2,c_norte,'DEMO-002','Familia ficticia Montes Prado','Sector ficticio, casa DEMO-002'),
    (f_3,c_sur,'DEMO-003','Familia ficticia Flores Valle','Sector ficticio, casa DEMO-003');

  -- Personas sin documentos de identidad, teléfonos ni correos de personas reales.
  INSERT INTO personas(id,primer_nombre,primer_apellido,segundo_apellido,fecha_nacimiento,ocupacion,estado_civil)
  SELECT overlay(overlay(md5(v_org::text||':semilla-demo-v1:persona-'||v.clave) placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid,v.nombre,v.apellido,v.segundo,
    v.nacimiento,v.ocupacion,v.civil
  FROM (VALUES
    ('11','Lucía','Rivera','DEMO Alba',DATE '1991-04-12','Comerciante','CASADA'),
    ('12','Mateo','Rivera','DEMO Alba',DATE '1989-07-25','Jornalero','CASADO'),
    ('13','Sara','Rivera','DEMO Alba',DATE '2016-08-20','Estudiante',NULL),
    ('21','Diana','Montes','DEMO Prado',DATE '1990-02-18','Agricultora','CASADA'),
    ('22','David','Montes','DEMO Prado',DATE '1988-11-03','Albañil','CASADO'),
    ('23','Eva','Montes','DEMO Prado',DATE '2017-09-10','Estudiante',NULL),
    ('31','Rosa','Flores','DEMO Valle',DATE '1994-06-08','Comerciante','CASADA'),
    ('32','Luis','Flores','DEMO Valle',DATE '1992-01-19','Agricultor','CASADO'),
    ('33','Nora','Flores','DEMO Valle',DATE '2019-03-21','Estudiante',NULL)
  ) v(clave,nombre,apellido,segundo,nacimiento,ocupacion,civil);

  INSERT INTO miembros_familia(familia_id,persona_id,parentesco_id,es_jefe_hogar,referente_tipo,asiste_escuela,grado_estudio_id)
  SELECT v.familia,overlay(overlay(md5(v_org::text||':semilla-demo-v1:persona-'||v.clave) placing '3' from 13 for 1) placing '8' from 17 for 1)::uuid,
    CASE v.tipo WHEN 'CONYUGE' THEN v_conyuge WHEN 'HIJO' THEN v_hijo ELSE NULL END,
    v.tipo='MADRE',CASE WHEN v.tipo='MADRE' THEN 'MADRE' ELSE NULL END,
    v.tipo='HIJO',CASE WHEN v.tipo='HIJO' THEN
      (SELECT id FROM grados_estudio WHERE organizacion_id IS NULL AND activo AND nombre=v.grado LIMIT 1) ELSE NULL END
  FROM (VALUES
    (f_1,'11','MADRE',NULL),(f_1,'12','CONYUGE',NULL),(f_1,'13','HIJO','Cuarto grado'),
    (f_2,'21','MADRE',NULL),(f_2,'22','CONYUGE',NULL),(f_2,'23','HIJO','Tercer grado'),
    (f_3,'31','MADRE',NULL),(f_3,'32','CONYUGE',NULL),(f_3,'33','HIJO','Primer grado')
  ) v(familia,clave,tipo,grado);
  IF EXISTS (SELECT 1 FROM miembros_familia WHERE familia_id IN (f_1,f_2,f_3) AND asiste_escuela AND grado_estudio_id IS NULL) THEN
    RAISE EXCEPTION 'Falta el catálogo global de grados de estudio.';
  END IF;

  -- Marca transaccional: no representa una acción realizada por un usuario.
  INSERT INTO bitacora_auditoria(id,accion,nombre_entidad,entidad_id,valores_nuevos)
  VALUES (v_marca,'SEED_DEMO_SQL_01','semilla_demo_seed',v_org,
          jsonb_build_object('organizacionId',v_org,'origen','SQL_DEMO_FICTICIO','version',1,'paso',1));
  RAISE NOTICE 'Script 01 aplicado a Demo Organización correctamente.';
END
$seed$;
COMMIT;
