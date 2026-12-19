// Catálogo de formatos: nunca contiene valores de operaciones ni HTML ejecutable.
const campos=(obligatorios:string[],opcionales:string[])=>({obligatorios,opcionales});
export const catalogoPlantillas={
 solicitud_pago:campos(['referencia','estado','proyecto','beneficiario','monto','fecha','solicitante'],['concepto','observaciones']),
 autorizacion_pago:campos(['referencia','estado','proyecto','beneficiario','monto','revisor','fechaRevision','desembolsoConfirmado'],['concepto','observaciones']),
 orden_desembolso:campos(['referencia','solicitud','estado','proyecto','monto','metodo','fecha'],['concepto','observaciones']),
 comprobante_desembolso:campos(['referencia','solicitud','estado','proyecto','monto','metodo','fechaEntrega','receptor','confirmacion'],['observaciones']),
 expediente_desembolso:campos(['referencia','solicitud','estado','monto','evidencias'],['proyecto','metodo','observaciones']),
 ficha_proyecto:campos(['referencia','nombre','estado'],['comunidad','presupuesto','avance','responsable','fechas']),
 expediente_familia:campos(['referencia','familia','comunidad'],['responsables','telefono','ingresoMensual','cantidadIntegrantes','integrantes','escolaridad','fotoFamilia','fotoVivienda']),
 ficha_comunidad:campos(['referencia','nombre'],['zona','municipio','departamento','diagnostico']),
 informe_evidencias:campos(['referencia','proyecto','actividad','evidencias'],['comunidad','fecha','observaciones']),
 informe_donante:campos(['referencia','donante','proyectos'],['resultados','aportes','evidencias']),
} as const;
export type TipoPlantilla=keyof typeof catalogoPlantillas;
import {validarDiseno,type DisenoDocumental} from './plantillas-diseno.domain.js';
export type PlantillaDocumental={titulo:string;campos:string[];firmas:string[];pie:string;color:string;mostrarLogo:boolean;mostrarLema:boolean;diseno?:DisenoDocumental};
export function esTipoPlantilla(v:unknown):v is TipoPlantilla{return typeof v==='string'&&Object.prototype.hasOwnProperty.call(catalogoPlantillas,v);}
export function validarPlantilla(tipo:unknown,entrada:unknown):PlantillaDocumental|null{
 if(!esTipoPlantilla(tipo)||!entrada||typeof entrada!=='object'||Array.isArray(entrada))return null;
 const d=entrada as Record<string,unknown>;
 const claves=['titulo','campos','firmas','pie','color','mostrarLogo','mostrarLema'];
 if(claves.some(k=>!Object.prototype.hasOwnProperty.call(d,k))||Object.keys(d).some(k=>!claves.includes(k)&&k!=='diseno'))return null;
 const texto=(v:unknown,max:number):v is string=>typeof v==='string'&&v.length<=max&&!/[\u0000-\u001f\u007f]/.test(v);
 if(!texto(d.titulo,150)||!d.titulo.trim()||!texto(d.pie,300)||typeof d.color!=='string'||!/^#[0-9a-fA-F]{6}$/.test(d.color)||typeof d.mostrarLogo!=='boolean'||typeof d.mostrarLema!=='boolean')return null;
 const c=catalogoPlantillas[tipo];const permitidos=[...c.obligatorios,...c.opcionales];
 if(!Array.isArray(d.campos)||d.campos.length>permitidos.length||d.campos.some(v=>typeof v!=='string'||!permitidos.includes(v))||new Set(d.campos).size!==d.campos.length||c.obligatorios.some(v=>!(d.campos as unknown[]).includes(v)))return null;
 if(!Array.isArray(d.firmas)||d.firmas.length>4||!d.firmas.every(v=>texto(v,100)&&v.trim()))return null;
 const diseno=d.diseno===undefined?undefined:validarDiseno(d.diseno,d.campos);
 if(diseno===null)return null;
 if(tipo==='expediente_familia'&&diseno?.bloques.some(b=>['foto','galeria','comparativa'].includes(b.tipo)))return null;
 return {...(diseno?{diseno}:{}),titulo:d.titulo.trim(),campos:[...d.campos],firmas:d.firmas.map(v=>v.trim()),pie:d.pie.trim(),color:d.color.toUpperCase(),mostrarLogo:d.mostrarLogo,mostrarLema:d.mostrarLema};
}
