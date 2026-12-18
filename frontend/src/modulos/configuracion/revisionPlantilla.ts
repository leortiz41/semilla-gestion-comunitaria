import type { AvanceConFotografias } from '../../lib/api';
import type { Formato } from './plantillasApi';

export function valoresEvidencia(a: AvanceConFotografias, cantidad: number): Record<string,string> {
  return {
    referencia: 'Avance ' + a.avanceId,
    proyecto: a.proyecto,
    actividad: a.actividad,
    comunidad: a.comunidad,
    fecha: a.fecha.slice(0, 10),
    evidencias: cantidad + ' seleccionadas de ' + a.cantidadEvidencias + ' registradas',
    observaciones: a.observaciones || a.descripcion || 'Sin registrar'
  };
}

export function revisarPlantilla(formato: Formato, obligatorios: string[]) {
  const errores: string[] = [];
  const campos = formato.diseno?.bloques.filter(b => b.tipo === 'campo').map(b => b.valor) ?? formato.campos;
  if (!formato.titulo.trim()) errores.push('Escribí el título del documento.');
  if (formato.firmas.some(f => !f.trim())) errores.push('Completá las firmas vacías.');
  if (formato.diseno?.bloques.some(b => ['foto','galeria','comparativa'].includes(b.tipo) && !b.valor.trim()))
    errores.push('Completá los títulos de los bloques fotográficos.');
  const faltantes = obligatorios.filter(c => !campos.includes(c));
  if (faltantes.length) errores.push('Faltan campos obligatorios: ' + faltantes.join(', '));
  return errores;
}
