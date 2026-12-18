import {obtenerReporteFinanciero,listarComunidades,obtenerProyectosAdministrativos,obtenerIndiceFotografias,type AvanceConFotografias} from '../../lib/api';
import type {ProyectoCartera} from './cartera';
export type Fila=string[];
export type Informe={proyectos?:ProyectoCartera[];moneda?:string;titulo:string;columnas:string[];filas:Fila[];avances?:AvanceConFotografias[]};
export const catalogo=[
 {id:'financiero',titulo:'Reporte financiero',categoria:'Gestión financiera',descripcion:'Presupuestos, compromisos, desembolsos y saldos por proyecto.',permiso:'pagos.gestionar'},
 {id:'proyectos',titulo:'Cartera de proyectos',categoria:'Gestión de proyectos',descripcion:'Estado, fechas y presupuesto de los proyectos.',permiso:'proyectos.ver'},
 {id:'comunidades',titulo:'Cobertura de comunidades',categoria:'Impacto comunitario',descripcion:'Cobertura territorial y estado de comunidades.',permiso:'comunidades.ver'},
 {id:'evidencias',titulo:'Índice de evidencias',categoria:'Seguimiento',descripcion:'Consulta y exportación de registros de avances.',permiso:'evidencias.ver'},
 {id:'consolidado',titulo:'Informe fotográfico consolidado',categoria:'Documentación fotográfica',descripcion:'Selecciona fotografías de varias actividades y aplica el diseño de Studio.',permiso:'evidencias.ver'},
] as const;
export type Id=typeof catalogo[number]['id'];
export async function consultar(token:string,id:Id):Promise<Informe>{
 if(id==='financiero'){
  const {proyectos}=await obtenerReporteFinanciero(token);
  const moneda=proyectos[0]?.moneda??'';
  const m=(nombre:string)=>nombre+(moneda?' ('+moneda+')':'');
  return {moneda,titulo:'Reporte financiero',columnas:['Proyecto','Comunidad',m('Presupuesto'),m('Comprometido'),m('Registrado'),m('Confirmado'),m('Pendiente de confirmar'),m('Pendiente de registrar'),m('Saldo presupuestario'),m('Saldo por comprometer'),'Ejecución (%)','Estado'],filas:proyectos.map(p=>[p.proyecto,p.comunidad,p.presupuesto,p.comprometido,p.reservado,p.confirmado,p.pendienteConfirmar,p.pendienteRegistrar,p.saldoPresupuestario,p.saldoPorComprometer,p.ejecucionPorcentaje??'', [p.sinPresupuesto?'Sin presupuesto':'',p.sobreejecucion?'Sobreejecución':'',p.inconsistencia?'Revisar movimientos':''].filter(Boolean).join(' · ')||'Sin alertas'])};
 }
 if(id==='proyectos'){
  const d=await obtenerProyectosAdministrativos(token);
  return {proyectos:d.proyectos,moneda:d.moneda,titulo:'Cartera de proyectos',columnas:['Proyecto','Comunidad','Tipo','Estado','Inicio','Fin','Presupuesto ('+d.moneda+')'],filas:d.proyectos.map(p=>[p.nombre,p.comunidad,p.tipo,p.estado,p.fechaInicio,p.fechaFin??'',String(p.presupuesto)])};
 }
 if(id==='comunidades'){
  const d=await listarComunidades(token);
  return {titulo:'Cobertura de comunidades',columnas:['Comunidad','Zona','Municipio','Departamento','Estado'],filas:d.comunidades.map(c=>[c.nombre,c.nombreZona??'',c.municipio,c.departamento,c.activo?'Activa':'Inactiva'])};
 }
 const d=await obtenerIndiceFotografias(token);
 return {titulo:id==='consolidado'?'Informe fotográfico consolidado':'Índice de evidencias',columnas:['Proyecto','Comunidad','Actividad','Fecha','Revisión','Evidencias'],avances:d.avances,filas:d.avances.map(a=>[a.proyecto,a.comunidad,a.actividad,a.fecha,a.estadoRevision,String(a.cantidadEvidencias)])};
}
