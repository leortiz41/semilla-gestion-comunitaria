import type { Diseno } from './tiposPlantilla';

type Preferencias = { papel?: Diseno['papel']; orientacion?: Diseno['orientacion']; margenMm?: number };

export function paginaImpresion(identidad: Preferencias, diseno?: Diseno) {
   const elegido=diseno?.papel??identidad.papel;const papel=elegido==='A4'?'A4':elegido==='LEGAL'?'legal':'letter';
   const horizontal=(diseno?.orientacion??identidad.orientacion)==='landscape';
   const margen=diseno?.margen??(typeof identidad.margenMm==='number'&&Number.isFinite(identidad.margenMm)?Math.min(35,Math.max(8,identidad.margenMm)):15);
   const ancho=papel==='A4'?(horizontal?297:210):papel==='legal'?(horizontal?356:216):(horizontal?279:216);
   const alto=papel==='A4'?(horizontal?210:297):papel==='legal'?(horizontal?216:356):(horizontal?216:279);
   const compacto=alto-2*margen<219;
   return `\n@media screen{.semilla-reporte-impreso{max-width:${ancho}mm;min-height:${alto}mm;padding:${margen}mm;--margen:${margen}mm}}\n.semilla-reporte-impreso{--alto-util:${alto-2*margen-2}mm;--unidad:${compacto?1.5:3}mm;--paisaje:${compacto?21:39}mm;--titulo:${compacto?25:33}pt}\n@page{size:${papel} ${horizontal?'landscape':'portrait'};margin:${margen}mm}`;
 }
