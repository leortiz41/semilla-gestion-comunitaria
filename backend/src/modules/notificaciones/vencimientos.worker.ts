import type {Pool} from 'pg';
import {registrarVencimientosActividades} from './internas.repository.js';

/** Ejecución local o en producción, sin dependencia del proveedor de mensajería. */
export function iniciarWorkerVencimientos(db:Pick<Pool,'query'>,intervaloMs=15*60*1000){
 let ocupado=false;
 const tick=async()=>{
  if(ocupado)return;
  ocupado=true;
  try{await registrarVencimientosActividades(db);}
  catch{console.warn('Error generando recordatorios de actividades.');}
  finally{ocupado=false;}
 };
 const timer=setInterval(()=>{void tick();},intervaloMs);
 timer.unref();
 void tick();
 return ()=>clearInterval(timer);
}
