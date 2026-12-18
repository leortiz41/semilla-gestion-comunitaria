import type {Bloque,Formato} from './tiposPlantilla';

export const etiquetasFichaFamilia:Record<string,string>={
 referencia:'Código familiar',familia:'Familia / referente',comunidad:'Comunidad',
 responsables:'Padres, tutores y responsables',telefono:'Teléfono de contacto',ingresoMensual:'Ingreso mensual del hogar',
 cantidadIntegrantes:'Integrantes activos',integrantes:'Integrantes del hogar',escolaridad:'Escolaridad',
 fotoFamilia:'Fotografía familiar',fotoVivienda:'Fotografía de vivienda actual',
};
export const camposFotoFamilia=['fotoFamilia','fotoVivienda'];
export const ejemploFichaFamilia:Record<string,string>={
 referencia:'FAM-0001',familia:'María Elena López García',comunidad:'Comunidad de ejemplo',
 responsables:'María Elena López García · Madre\nJosé Ramón Pérez Díaz · Cónyuge',
 telefono:'9999-0000',ingresoMensual:'L 5,000.00 · Evaluación 2026-01-15',
 cantidadIntegrantes:'4',integrantes:'María Elena López García · Madre\nJosé Ramón Pérez Díaz · Cónyuge\nAna Pérez López · Hija\nLuis Pérez López · Hijo',
 escolaridad:'Ana Pérez López · 4.º grado\nLuis Pérez López · 1.º grado',
};
export function fichaFamiliaPredeterminada(color='#286b48',mostrarLogo=true,mostrarLema=true):Formato{
 const campos=['referencia','comunidad','familia','responsables','telefono','ingresoMensual','cantidadIntegrantes','integrantes','fotoFamilia','fotoVivienda'];
 const completos=['familia','responsables','cantidadIntegrantes','integrantes'];
 return {titulo:'Ficha de presentación familiar',campos,firmas:[],pie:'',color,mostrarLogo,mostrarLema,
  diseno:{esquema:1,fuente:'Arial',papel:'LETTER',orientacion:'portrait',margen:12,bloques:campos.map((valor):Bloque=>({tipo:'campo',valor,ancho:completos.includes(valor)?2:1,alineacion:'left',tamano:10,negrita:false}))}};
}
// Las versiones anteriores no eran operativas. No exponer observaciones internas ni galerías ajenas al hogar.
export function normalizarFichaFamilia(formato:Formato):Formato{
 const campos=formato.campos.filter(c=>Object.hasOwn(etiquetasFichaFamilia,c));
 const diseno=formato.diseno?{...formato.diseno,bloques:formato.diseno.bloques.filter(b=>b.tipo==='texto'||b.tipo==='separador'||(b.tipo==='campo'&&campos.includes(b.valor)))}:undefined;
 return {...formato,campos,...(diseno?{diseno}:{} )};
}
