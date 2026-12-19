export type BloqueDocumental={tipo:'campo'|'texto'|'separador'|'foto'|'galeria'|'comparativa';valor:string;ancho:1|2;alineacion:'left'|'center'|'right';tamano:number;negrita:boolean};
export type DisenoDocumental={esquema:1;fuente:'Arial'|'Georgia'|'Verdana';papel:'A4'|'LETTER'|'LEGAL';orientacion:'portrait'|'landscape';margen:number;bloques:BloqueDocumental[]};
const objeto=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const exacto=(v:Record<string,unknown>,keys:string[])=>Object.keys(v).length===keys.length&&keys.every(k=>Object.prototype.hasOwnProperty.call(v,k));
export function validarDiseno(v:unknown,campos:string[]):DisenoDocumental|null{
 if(!objeto(v)||!exacto(v,['esquema','fuente','papel','orientacion','margen','bloques'])||v.esquema!==1||!['Arial','Georgia','Verdana'].includes(String(v.fuente))||typeof v.fuente!=='string'||!['A4','LETTER','LEGAL'].includes(String(v.papel))||typeof v.papel!=='string'||!['portrait','landscape'].includes(String(v.orientacion))||typeof v.orientacion!=='string'||typeof v.margen!=='number'||!Number.isInteger(v.margen)||v.margen<8||v.margen>35||!Array.isArray(v.bloques)||v.bloques.length>40)return null;
 const usados:string[]=[];
 for(const b of v.bloques){
  if(!objeto(b)||!exacto(b,['tipo','valor','ancho','alineacion','tamano','negrita'])||!['campo','texto','separador','foto','galeria','comparativa'].includes(String(b.tipo))||typeof b.tipo!=='string'||typeof b.valor!=='string'||b.valor.length>200||/[\u0000-\u001f\u007f]/.test(b.valor)||(b.ancho!==1&&b.ancho!==2)||typeof b.alineacion!=='string'||!['left','center','right'].includes(b.alineacion)||typeof b.tamano!=='number'||!Number.isInteger(b.tamano)||b.tamano<8||b.tamano>24||typeof b.negrita!=='boolean')return null;
  if(b.tipo==='campo')usados.push(b.valor);
  if(b.tipo==='separador'&&b.valor!=='')return null;
  if(['foto','galeria','comparativa'].includes(b.tipo)&&(!b.valor.trim()||b.valor.length>120))return null;
 }
 if(v.bloques.filter(b=>['foto','galeria','comparativa'].includes(b.tipo)).length>12)return null;
 if(usados.length!==campos.length||usados.some((c,i)=>c!==campos[i]))return null;
 if(new TextEncoder().encode(JSON.stringify(v)).length>10000)return null;
 return v as unknown as DisenoDocumental;
}
