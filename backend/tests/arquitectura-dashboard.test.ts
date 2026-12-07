import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import type {Pool} from 'pg';
import {validarConfiguracionDashboard} from '../src/modules/dashboard/dashboard.domain.js';
import {consultarPreferenciasDashboard,persistirPreferenciasDashboard,consultarEstadisticasDashboard} from '../src/modules/dashboard/dashboard.repository.js';
test('Dashboard: configuración válida y widgets duplicados o fuera de límites rechazados',()=>{
 const posicion={id:'proyectos',x:0,y:0,w:4,h:3};
 assert.equal(validarConfiguracionDashboard({visibles:['proyectos'],posiciones:[posicion]}),true);
 assert.equal(validarConfiguracionDashboard({visibles:['proyectos','proyectos'],posiciones:[posicion]}),false);
 assert.equal(validarConfiguracionDashboard({visibles:['desconocido'],posiciones:[]}),false);
 assert.equal(validarConfiguracionDashboard({visibles:['proyectos'],posiciones:[{...posicion,x:11}]}),false);
});
test('Dashboard: preferencias aisladas por usuario y organización',async()=>{
 const llamadas:{sql:string;args:unknown[]}[]=[];
 const db={query:async(sql:string,args:unknown[])=>{llamadas.push({sql,args});return {rows:[],rowCount:0};}} as unknown as Pick<Pool,'query'>;
 assert.equal(await consultarPreferenciasDashboard(db,'usuario-a','org-a'),null);
 assert.equal(await persistirPreferenciasDashboard(db,'usuario-a','org-a',{visibles:[],posiciones:[]}),false);
 assert.deepEqual(llamadas[0].args,['usuario-a','org-a']);
 assert.match(llamadas[0].sql,/usuario_id=\$1 AND organizacion_id=\$2/);
 assert.match(llamadas[1].sql,/u.id=\$1 AND u.organizacion_id=\$2 AND u.activo/);
});
test('Dashboard: estadísticas parametrizadas por organización',async()=>{
 const llamadas:{sql:string;args:unknown[]}[]=[];
 const db={query:async(sql:string,args:unknown[])=>{llamadas.push({sql,args});return {rows:[]};}} as unknown as Pick<Pool,'query'>;
 const r=await consultarEstadisticasDashboard(db,'org-a',{meses:6});
 assert.equal(r.proyectosTotales,0);
 assert.equal(r.moneda,'HNL');
 assert.equal(llamadas.length,5);
 for(const l of llamadas.slice(0,4)){assert.deepEqual(l.args,['org-a',null,null,null,6]);assert.match(l.sql,/c.organizacion_id=\$1/);}
 assert.deepEqual(llamadas[4].args,['org-a']);
});
test('Dashboard: router y controlador no contienen consultas SQL directas',()=>{
 for(const archivo of ['dashboard.routes.ts','dashboard.controller.ts']){
 const s=readFileSync(new URL('../src/modules/dashboard/'+archivo,import.meta.url),'utf8');
 assert.doesNotMatch(s,/databasePool|\.query\(/);
 }
});

test('Dashboard: servicio independiente de infraestructura conserva filtros y preferencias',async()=>{
 const {crearServicioDashboard}=await import('../src/modules/dashboard/dashboard.service.js');
 const llamadas:unknown[][]=[];
 const resumen={comunidadesRegistradas:2,comunidadesActivas:1};
 const filtros={comunidades:[],proyectos:[],areas:[]};
 const estadisticas={moneda:'HNL',proyectosTotales:0,proyectosActivos:0,proyectosFinalizados:0,presupuestoAsignado:0,evidenciasRegistradas:0,avancesValidados:0,proyectosPorEstado:[],avancesPorMes:[],proyectosPorArea:[]};
 const config={visibles:[],posiciones:[]};
 const servicio=crearServicioDashboard({
  consultarResumenDashboard:async(org)=>{llamadas.push(['resumen',org]);return resumen;},
  consultarFiltrosDashboard:async(org)=>{llamadas.push(['filtros',org]);return filtros;},
  consultarEstadisticasDashboard:async(org,f)=>{llamadas.push(['estadisticas',org,f]);return estadisticas;},
  consultarPreferenciasDashboard:async(u,org)=>{llamadas.push(['leer',u,org]);return config;},
  persistirPreferenciasDashboard:async(u,org,c)=>{llamadas.push(['guardar',u,org,c]);return false;},
 });
 assert.equal(await servicio.obtenerResumenDashboard('org'),resumen);
 assert.equal(await servicio.obtenerFiltrosDashboard('org'),filtros);
 assert.equal(await servicio.obtenerEstadisticasDashboard('org',{meses:6}),estadisticas);
 assert.equal(await servicio.obtenerEstadisticasDashboard('org'),estadisticas);
 assert.equal(await servicio.obtenerPreferenciasDashboard('u','org'),config);
 assert.equal(await servicio.guardarPreferenciasDashboard('u','org',config),false);
 assert.deepEqual(llamadas,[['resumen','org'],['filtros','org'],['estadisticas','org',{meses:6}],['estadisticas','org',{}],['leer','u','org'],['guardar','u','org',config]]);
 const fuente=readFileSync(new URL('../src/modules/dashboard/dashboard.service.ts',import.meta.url),'utf8');
 assert.doesNotMatch(fuente,/databasePool|config\/database|\.repository\.js|\.query\(/);
});
test('Dashboard: composición mantiene consultas y parámetros de identidad',async()=>{
 const {crearPersistenciaDashboard}=await import('../src/modules/dashboard/dashboard.composition.js');
 const {crearServicioDashboard}=await import('../src/modules/dashboard/dashboard.service.js');
 const llamadas:{sql:string;args:unknown[]}[]=[];
 const db={query:async(sql:string,args:unknown[])=>{llamadas.push({sql,args});return {rows:[],rowCount:0};}} as unknown as Pick<Pool,'query'>;
 const servicio=crearServicioDashboard(crearPersistenciaDashboard(db));
 assert.deepEqual(await servicio.obtenerResumenDashboard('org'),{comunidadesRegistradas:0,comunidadesActivas:0});
 assert.equal(await servicio.obtenerPreferenciasDashboard('u','org'),null);
 assert.equal(await servicio.guardarPreferenciasDashboard('u','org',{}),false);
 assert.deepEqual(llamadas.map(x=>x.args),[['org'],['u','org'],['u','org','{}']]);
 assert.match(llamadas[2].sql,/u.id=\$1 AND u.organizacion_id=\$2 AND u.activo/);
 assert.throws(()=>crearServicioDashboard(null).obtenerResumenDashboard('org'),/base de datos no está configurada/);
});
