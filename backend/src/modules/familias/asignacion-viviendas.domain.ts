import {esUuid} from '../../domain/expediente.js';
export type AsignacionVivienda={familiaId:string;brigadaId:string;cuentaId:string;proyectoId?:string;nombreProyecto:string;fechaInicio:string;nivelRiesgo:string;numeroIntegrantes:number;numeroHabitaciones:number};
export function validarAsignacion(body:Record<string,unknown>):AsignacionVivienda|null{
 const {familiaId,brigadaId,cuentaId,proyectoId,fechaInicio,nivelRiesgo,numeroIntegrantes,numeroHabitaciones:habitaciones}=body;
 const nuevo=!proyectoId;
 const nombre=typeof body.nombreProyecto==='string'?body.nombreProyecto.trim():'';
 if(!esUuid(familiaId)||!esUuid(brigadaId)||!esUuid(cuentaId)||(!nuevo&&!esUuid(proyectoId))||
 (nuevo&&(!nombre||nombre.length>200||typeof fechaInicio!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(fechaInicio)))||
 typeof nivelRiesgo!=='string'||!['BAJO','MEDIO','ALTO','CRITICO'].includes(nivelRiesgo)||
 typeof numeroIntegrantes!=='number'||!Number.isInteger(numeroIntegrantes)||numeroIntegrantes<1||numeroIntegrantes>100||
 typeof habitaciones!=='number'||!Number.isInteger(habitaciones)||habitaciones<0||habitaciones>50)return null;
 return {familiaId,brigadaId,cuentaId,proyectoId:esUuid(proyectoId)?proyectoId:undefined,nombreProyecto:nombre,fechaInicio:typeof fechaInicio==='string'?fechaInicio:'',nivelRiesgo,numeroIntegrantes,numeroHabitaciones:habitaciones};
}
