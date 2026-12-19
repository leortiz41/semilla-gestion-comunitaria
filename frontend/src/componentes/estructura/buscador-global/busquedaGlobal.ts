import type {SeccionBarraLateral} from '../../../tipos/navegacion';
export type TipoRegistro='familias'|'comunidades'|'proyectos'|'donantes'|'pagos';
export type RegistroBusqueda={tipo:TipoRegistro;id:string;titulo:string;detalle:string;codigo?:string|null};
export type OpcionBusqueda={tipo:'modulo';seccion:SeccionBarraLateral;titulo:string}|RegistroBusqueda;
export const etiquetasRegistro:Record<TipoRegistro,string>={familias:'Familia',comunidades:'Comunidad',proyectos:'Proyecto',donantes:'Donante',pagos:'Solicitud de pago'};
export const normalizarBusqueda=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
export function filtrarModulos(modulos:{clave:SeccionBarraLateral;etiqueta:string}[],q:string):OpcionBusqueda[]{
 const tokens=normalizarBusqueda(q).split(/\s+/).filter(Boolean);
 return modulos.filter(m=>tokens.every(t=>normalizarBusqueda(m.etiqueta).includes(t))).map(m=>({tipo:'modulo',seccion:m.clave,titulo:m.etiqueta}));
}
export function siguienteIndice(actual:number,paso:number,total:number){
 return total?(actual+paso+total)%total:0;
}
export function consultaRegistrosValida(q:string){
 const v=normalizarBusqueda(q);
 return q.length<=80&&v.length>=2&&/[\p{L}\p{N}]/u.test(v)&&v.split(/\s+/).length<=8;
}
