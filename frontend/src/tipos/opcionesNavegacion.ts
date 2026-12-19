import type {SeccionBarraLateral} from './navegacion';
interface OpcionNavegacion {
  clave: SeccionBarraLateral;
  etiqueta: string;
}

const opcionesNavegacion: OpcionNavegacion[] = [
  { clave: 'dashboard', etiqueta: 'Dashboard' },
  { clave: 'comunidades', etiqueta: 'Comunidades' },
  { clave: 'familias', etiqueta: 'Familias' },
  { clave: 'proyectos', etiqueta: 'Proyectos' },
  { clave: 'mapa-impacto', etiqueta: 'Mapa de Impacto' },
  { clave: 'evidencias', etiqueta: 'Evidencias' },
  { clave: 'pagos', etiqueta: 'Pagos' },
  { clave: 'donantes', etiqueta: 'Donantes' },
  { clave: 'usuarios', etiqueta: 'Usuarios' },
  { clave: 'plataforma', etiqueta: 'Superadministración' },
  { clave: 'reportes', etiqueta: 'Reportes' },
  { clave: 'auditoria', etiqueta: 'Auditoría' },
  { clave: 'configuracion', etiqueta: 'Configuración' },
];

export function opcionesVisibles({esDonante,esSuperadministrador,puedeGestionarDonantes,puedeVerReportes,permisos}:{esDonante:boolean;esSuperadministrador:boolean;puedeGestionarDonantes:boolean;puedeVerReportes?:boolean;permisos:string[]}){
 return opcionesNavegacion.filter(({ clave }) =>
            esSuperadministrador ? clave === 'plataforma' : esDonante
              ? (clave === 'proyectos' && permisos.includes('proyectos.ver')) ||
                (clave === 'evidencias' && permisos.includes('evidencias.ver'))
              : clave !== 'plataforma' && (clave !== 'donantes' || puedeGestionarDonantes) && (
                clave === 'dashboard' ||
                (clave === 'reportes' && puedeVerReportes) ||
                (clave === 'comunidades' && permisos.includes('comunidades.ver')) ||
                (clave === 'familias' && permisos.includes('familias.ver')) ||
                (['proyectos','mapa-impacto'].includes(clave) && permisos.includes('proyectos.ver')) ||
                (clave === 'evidencias' && (permisos.includes('evidencias.ver') || permisos.includes('evidencias.gestionar'))) ||
                (clave === 'pagos' && permisos.includes('pagos.ver')) ||
                (clave === 'usuarios' && permisos.includes('usuarios.ver')) ||
                (clave === 'configuracion' && permisos.includes('usuarios.gestionar') && permisos.includes('usuarios.ver')) ||
                (clave === 'auditoria' && permisos.includes('auditoria.ver')) ||
                clave === 'donantes'
              )
          );
}
