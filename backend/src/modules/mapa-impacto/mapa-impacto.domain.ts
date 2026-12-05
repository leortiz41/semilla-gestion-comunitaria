type PosicionPanel = { id: 'diagrama' | 'detalle'; x: number; y: number; w: number; h: number };
type PosicionNodo = { x: number; y: number };
const patronNodo = /^(comunidad|proyecto|actividad|avance|evidencia):[0-9a-f-]{36}$/i;
const numeroEntero = (x: unknown, min: number, max: number) =>
  typeof x === 'number' && Number.isInteger(x) && x >= min && x <= max;
export function validarPaneles(valor: unknown): valor is PosicionPanel[] {
  if (!Array.isArray(valor) || valor.length !== 2) return false;
  const ids = valor.map((p) => p && typeof p === 'object' ? p.id : null);
  return new Set(ids).size === 2 && ids.includes('diagrama') && ids.includes('detalle') &&
    valor.every((p) => p && typeof p === 'object' &&
      numeroEntero(p.x, 0, 11) && numeroEntero(p.y, 0, 79) &&
      numeroEntero(p.w, 1, 12) && numeroEntero(p.h, 4, 14) && p.x + p.w <= 12);
}
export function validarNodos(valor: unknown): valor is Record<string, PosicionNodo> {
  if (!valor || typeof valor !== 'object' || Array.isArray(valor)) return false;
  const posiciones = Object.entries(valor);
  return posiciones.length <= 200 && posiciones.every(([id, p]) =>
    patronNodo.test(id) && p && typeof p === 'object' && !Array.isArray(p) &&
    typeof (p as PosicionNodo).x === 'number' && Number.isFinite((p as PosicionNodo).x) &&
    Math.abs((p as PosicionNodo).x) <= 20000 &&
    typeof (p as PosicionNodo).y === 'number' && Number.isFinite((p as PosicionNodo).y) &&
    Math.abs((p as PosicionNodo).y) <= 20000);
}
