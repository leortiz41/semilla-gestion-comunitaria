export interface ResumenDashboard {
  comunidadesRegistradas: number;
  comunidadesActivas: number;
}

export interface FiltrosDashboard {
  comunidades: { id: string; nombre: string }[];
  proyectos: { id: string; nombre: string; comunidadId: string; tipo: string }[];
  areas: string[];
}

export interface SeleccionDashboard {
  comunidadId?: string;
  proyectoId?: string;
  area?: string;
  meses?: 3 | 6 | 12;
}

export interface EstadisticasDashboard {
  moneda: string;
  proyectosTotales: number;
  proyectosActivos: number;
  proyectosFinalizados: number;
  presupuestoAsignado: number;
  evidenciasRegistradas: number;
  avancesValidados: number;
  proyectosPorEstado: { estado: string; cantidad: number }[];
  avancesPorMes: { mes: string; validados: number; enviados: number }[];
  proyectosPorArea: { area: string; cantidad: number }[];
}

const widgetsPermitidos = new Set(['proyectos','actividades','presupuesto','evidencias','estados','areas','avances','notificaciones','notificacionesInternas']);
export function validarConfiguracionDashboard(valor: unknown): valor is {
  visibles: string[];
  posiciones: { id: string; x: number; y: number; w: number; h: number }[];
} {
  if (!valor || typeof valor !== 'object' || Array.isArray(valor)) return false;
  const cfg = valor as Record<string, unknown>;
  if (!Array.isArray(cfg.visibles) || !Array.isArray(cfg.posiciones) ||
    cfg.visibles.length > widgetsPermitidos.size || cfg.posiciones.length > widgetsPermitidos.size) return false;
  const visibles = cfg.visibles as unknown[];
  const posiciones = cfg.posiciones as unknown[];
  const ids = posiciones.map((p) => p && typeof p === 'object' ? (p as Record<string, unknown>).id : undefined);
  if (new Set(visibles).size !== visibles.length || new Set(ids).size !== ids.length) return false;
  return visibles.every((id) => typeof id === 'string' && widgetsPermitidos.has(id)) &&
    posiciones.every((p) => {
      if (!p || typeof p !== 'object') return false;
      const { id, x, y, w, h } = p as Record<string, unknown>;
      return typeof id === 'string' && widgetsPermitidos.has(id) &&
        typeof x === 'number' && Number.isInteger(x) && x >= 0 && x < 12 &&
        typeof y === 'number' && Number.isInteger(y) && y >= 0 && y < 100 &&
        typeof w === 'number' && Number.isInteger(w) && w > 0 && w <= 12 && x + w <= 12 &&
        typeof h === 'number' && Number.isInteger(h) && h > 0 && h <= 12;
    });
}
