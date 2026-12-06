-- 039: separar permisos operativos de solicitud y autorización de pagos.
-- Aditiva e idempotente; aplicar mediante el procedimiento controlado de
-- migraciones de Development antes de validar el acceso desde la UI.
-- CAMPO: consultar Pagos y crear solicitudes; nunca recibe pagos.gestionar.
-- COORDINADOR: solicitar y revisar/gestionar, sujeto a restricciones por tenant.
BEGIN;

INSERT INTO roles_permisos (rol_id,permiso_id)
SELECT r.id,p.id FROM roles r JOIN permisos p ON p.codigo='pagos.ver'
WHERE r.nombre='CAMPO'
ON CONFLICT (rol_id,permiso_id) DO NOTHING;

INSERT INTO roles_permisos (rol_id,permiso_id)
SELECT r.id,p.id FROM roles r JOIN permisos p ON p.codigo='pagos.gestionar'
WHERE r.nombre='COORDINADOR'
ON CONFLICT (rol_id,permiso_id) DO NOTHING;

COMMIT;
