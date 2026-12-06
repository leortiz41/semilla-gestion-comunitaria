import {esFecha} from '../../domain/fecha.js';
export type DatosEntrega={fechaEntrega:string;receptor:string;observaciones:string};
export function hoyHonduras(){return new Intl.DateTimeFormat('en-CA',{timeZone:'America/Tegucigalpa',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());}
export function validarEntrega(d:unknown,hoy=hoyHonduras()):d is DatosEntrega{
 if(!d||typeof d!=='object')return false;
 const v=d as Partial<DatosEntrega>;
 return esFecha(v.fechaEntrega)&&v.fechaEntrega<=hoy&&typeof v.receptor==='string'&&v.receptor.trim().length>0&&v.receptor.trim().length<=180&&typeof v.observaciones==='string'&&v.observaciones.trim().length<=2000;
}
export function evidenciasRequeridas(metodo:string|null):readonly string[]|null{
 switch(metodo){case 'EFECTIVO':return ['RECIBO_FIRMADO'];case 'TRANSFERENCIA':return ['COMPROBANTE_TRANSFERENCIA'];case 'CHEQUE':return ['ENTREGA_CHEQUE','COBRO_CHEQUE'];case 'OTRO':return ['OTRO'];default:return null;}
}
export function puedeConfirmarEntrega(roles:readonly string[],autor:string|null,actor:string){
 return !!autor&&(roles.includes('ADMINISTRADOR')||(roles.includes('COORDINADOR')&&autor!==actor));
}
