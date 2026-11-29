import type {Solicitud} from '../tipos/pagos.types';
export const fechaSolicitud=(valor:string)=>{const partes=/^(\d{4})-(\d{2})-(\d{2})$/.exec(valor||'');return partes?`${partes[3]}/${partes[2]}/${partes[1]}`:'Sin fecha registrada';};
export const saldo=(s:Solicitud)=>Math.max(0,Math.round(s.monto*100)-Math.round(s.reservado*100))/100;
export const dinero=(n:number)=>new Intl.NumberFormat('es-HN',{style:'currency',currency:'HNL'}).format(n);
