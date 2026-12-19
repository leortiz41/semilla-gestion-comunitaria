import { useMemo, useState } from 'react';
import type { Informe } from './consultarReporte';
import { indicesFiltrados } from './filtrosReporte';

export function useFiltrosReporte(informe: Informe | null) {
 const [busqueda,setBusqueda]=useState('');
 const [filtros,setFiltros]=useState<Record<string,string>>({});
 const [desde,setDesde]=useState(''),[hasta,setHasta]=useState('');
 const [pagina,setPagina]=useState(1);
 const columnasFiltro=useMemo(()=>informe?.columnas.map((nombre,i)=>({nombre,i})).filter(c=>['Proyecto','Comunidad','Tipo','Estado','Zona','Municipio','Departamento','Revisión','Actividad'].includes(c.nombre))??[],[informe]);
 const valoresFiltro=useMemo(()=>columnasFiltro.map(c=>({...c,valores:[...new Set(informe?.filas.map(f=>f[c.i]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es'))})),[informe,columnasFiltro]);
 const periodoValido=!desde||!hasta||desde<=hasta;
 const indices=useMemo(()=>indicesFiltrados(informe,busqueda,filtros,desde,hasta),[informe,busqueda,filtros,desde,hasta]);
 const filas=useMemo(()=>indices.map(i=>informe!.filas[i]),[indices,informe]);
 const avances=useMemo(()=>informe?.avances?indices.map(i=>informe.avances![i]):[],[informe,indices]);
 const resumenFiltros=[busqueda.trim()&&'Búsqueda: '+busqueda.trim(),...Object.entries(filtros).filter(([,v])=>v).map(([k,v])=>k+': '+v),desde&&'Desde: '+desde,hasta&&'Hasta: '+hasta].filter(Boolean).join(' · ')||'Sin filtros';
 const periodo=desde||hasta?(desde||'Inicio')+' a '+(hasta||'la fecha'):'Corte al '+new Date().toLocaleDateString('es-HN');
 function limpiar(){setBusqueda('');setFiltros({});setDesde('');setHasta('');setPagina(1);}
 return {busqueda,setBusqueda,filtros,setFiltros,desde,setDesde,hasta,setHasta,pagina,setPagina,valoresFiltro,periodoValido,indices,filas,avances,resumenFiltros,periodo,limpiar};
}
