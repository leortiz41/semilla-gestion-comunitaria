/**
 * Reglas monetarias puras para el flujo administrativo de pagos.
 * Los importes del API se reciben en unidades monetarias; los cálculos
 * de saldos se comparan en centavos enteros para evitar errores binarios.
 */
const MAXIMO_MONTO = 100_000_000;
export function importeValido(valor: unknown): valor is number {
  return typeof valor === 'number' && Number.isFinite(valor) && valor > 0 &&
    valor <= MAXIMO_MONTO && Math.abs(Math.round(valor * 100) - valor * 100) < 0.000001;
}

export function centavos(valor: number): number {
  if (!Number.isFinite(valor)) throw new RangeError('Importe no finito.');
  return Math.round(valor * 100);
}

export function presupuestoDisponible(
  presupuesto: number, compromisos: number, importeSolicitud: number,
): boolean {
  return [presupuesto, compromisos, importeSolicitud].every(Number.isFinite) &&
    centavos(presupuesto) > 0 &&
    centavos(compromisos) >= 0 &&
    centavos(importeSolicitud) > 0 &&
    centavos(compromisos) + centavos(importeSolicitud) <= centavos(presupuesto);
}

export function abonoDentroDelSaldo(
  importeAutorizado: number, abonosReservados: number, nuevoAbono: number,
): boolean {
  return [importeAutorizado, abonosReservados, nuevoAbono].every(Number.isFinite) &&
    centavos(importeAutorizado) > 0 &&
    centavos(abonosReservados) >= 0 &&
    centavos(nuevoAbono) > 0 &&
    centavos(abonosReservados) + centavos(nuevoAbono) <= centavos(importeAutorizado);
}

export function solicitudTotalmentePagada(
  importeAutorizado: number, confirmadoAnterior: number, abonoConfirmado: number,
): boolean {
  return abonoDentroDelSaldo(importeAutorizado, confirmadoAnterior, abonoConfirmado) &&
    centavos(confirmadoAnterior) + centavos(abonoConfirmado) === centavos(importeAutorizado);
}
