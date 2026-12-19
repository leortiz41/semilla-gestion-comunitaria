export type SeccionAdministrativa =
  | 'dashboard'
  | 'comunidades'
  | 'familias'
  | 'proyectos'
  | 'mapa-impacto'
  | 'evidencias'
  | 'pagos'
  | 'donantes'
  | 'usuarios'
  | 'plataforma'
  | 'configuracion'
  | 'auditoria'
  | 'perfil'
  | 'notificaciones'
  | 'reportes';

export type SeccionBarraLateral = Exclude<SeccionAdministrativa, 'perfil' | 'notificaciones'>;

export type SubseccionComunidades = 'listado' | 'nueva' | 'zonas';
