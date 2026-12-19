import {accesoSolicitudes} from '../../domain/autorizacion-pagos.js';
export const tiposBusqueda=['familias','comunidades','proyectos','donantes','pagos'] as const;
export type TipoBusqueda=typeof tiposBusqueda[number];
export type ActorBusqueda={organizacionId:string;sub:string;roles:readonly string[];permisos:readonly string[]};
export type FilaBusqueda={id:string;titulo:string;detalle:string;codigo?:string|null};
export type ResultadoBusqueda=FilaBusqueda&{tipo:TipoBusqueda};
export function tokensBusqueda(valor:unknown):string[]|null{
 if(typeof valor!=='string'||valor.length>80)return null;
 const limpio=valor.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 if(limpio.length<2||!/[\p{L}\p{N}]/u.test(limpio))return null;
 const tokens=limpio.split(/\s+/);
 return tokens.length<=8?tokens:null;
}
export function tiposPermitidos(actor:ActorBusqueda):TipoBusqueda[]{
 const {roles,permisos}=actor;
 if(roles.some(r=>['DONANTE','CONSULTA','SUPERADMINISTRADOR'].includes(r)))return [];
 const equipo=roles.some(r=>['ADMINISTRADOR','COORDINADOR','CAMPO'].includes(r));
 const tiene=(p:string)=>permisos.includes(p);
 return tiposBusqueda.filter(tipo=>{
  switch(tipo){
   case 'familias':return equipo&&tiene('familias.ver')&&tiene('comunidades.ver');
   case 'comunidades':return tiene('comunidades.ver');
   case 'proyectos':return tiene('proyectos.ver');
   case 'donantes':return roles.includes('ADMINISTRADOR')&&['usuarios.gestionar','proyectos.gestionar','evidencias.gestionar'].every(tiene);
   case 'pagos':return accesoSolicitudes(actor)!=='ninguno';
  }
 });
}
