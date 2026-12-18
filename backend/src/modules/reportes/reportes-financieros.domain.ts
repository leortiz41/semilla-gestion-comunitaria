// PostgreSQL entrega importes decimales como texto. Operar en centavos evita errores binarios.
export function centavos(valor: string): bigint {
  if (!/^-?\d+(\.\d{1,2})?$/.test(valor)) throw new Error('Importe monetario inválido');
  const negativo=valor.startsWith('-');
  const [entero,decimal='']=valor.replace(/^-/,'').split('.');
  const resultado=BigInt(entero)*100n+BigInt(decimal.padEnd(2,'0'));
  return negativo ? -resultado : resultado;
}

export function importe(valor: bigint): string {
  const absoluto=valor<0n?-valor:valor;
  return (valor<0n?'-':'')+String(absoluto/100n)+'.'+String(absoluto%100n).padStart(2,'0');
}

export function calcularFinanzas(datos: {presupuesto:string; comprometido:string; reservado:string; confirmado:string}) {
  const p=centavos(datos.presupuesto),c=centavos(datos.comprometido);
  const r=centavos(datos.reservado),d=centavos(datos.confirmado);
  return {
    saldoPresupuestario:importe(p-d),
    saldoPorComprometer:importe(p-c),
    pendienteConfirmar:importe(r-d),
    pendienteRegistrar:importe(c-r),
    ejecucionPorcentaje:p>0n?importe((d*10000n+p/2n)/p):null,
    sinPresupuesto:p===0n,
    sobreejecucion:d>p,
    inconsistencia:r<c?d>r:d>r||r>c,
  };
}
