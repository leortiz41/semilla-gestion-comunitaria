import type { Pool } from 'pg';
import { parametros,presentar,csvCampo } from './auditoria.domain.js';
import * as repo from './auditoria.repository.js';
type DB=Pick<Pool,'query'>;
export function resumen(db:DB,org:string,filtros:Record<string,unknown>){return repo.consultarResumen(db,org,parametros(filtros));}
export async function eventos(db:DB,org:string,filtros:Record<string,unknown>){
 const pagina=Math.max(1,Math.min(100000,Math.floor(Number(filtros.pagina)||1)));
 const tamano=Math.max(1,Math.min(100,Math.floor(Number(filtros.tamano)||25)));
 const r=await repo.consultarEventos(db,org,parametros(filtros),pagina,tamano);
 return {...r,eventos:r.eventos.map(presentar)};
}
export async function exportar(db:DB,org:string,filtros:Record<string,unknown>){
 const rows=await repo.consultarExportacion(db,org,parametros(filtros));
 const encabezado=['Fecha','Acción','Entidad','ID entidad','Usuario','Detalle anterior','Detalle nuevo'];
 const lineas=rows.map(row=>{const e=presentar(row);return [e.fecha,e.accion,e.entidad,e.entidadId,e.usuario,JSON.stringify(e.antes??''),JSON.stringify(e.despues??'')].map(csvCampo).join(',');});
 return '\uFEFF'+[encabezado.map(csvCampo).join(','),...lineas].join('\r\n');
}
