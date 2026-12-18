import type {Pool} from 'pg';
import {consultarFinanzasPorProyecto} from './reportes-financieros.repository.js';
import {calcularFinanzas} from './reportes-financieros.domain.js';

export async function obtenerReporteFinanciero(db:Pick<Pool,'query'>,organizacionId:string){
  const filas=await consultarFinanzasPorProyecto(db,organizacionId);
  return {proyectos:filas.map(fila=>({...fila,...calcularFinanzas(fila)}))};
}
