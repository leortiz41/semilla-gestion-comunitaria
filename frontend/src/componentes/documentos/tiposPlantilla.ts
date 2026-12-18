export type Bloque={tipo:'campo'|'texto'|'separador'|'foto'|'galeria'|'comparativa';valor:string;ancho:1|2;alineacion:'left'|'center'|'right';tamano:number;negrita:boolean};
export type Diseno={esquema:1;fuente:'Arial'|'Georgia'|'Verdana';papel:'A4'|'LETTER'|'LEGAL';orientacion:'portrait'|'landscape';margen:number;bloques:Bloque[]};
export type Formato={titulo:string;campos:string[];firmas:string[];pie:string;color:string;mostrarLogo:boolean;mostrarLema:boolean;diseno?:Diseno};
