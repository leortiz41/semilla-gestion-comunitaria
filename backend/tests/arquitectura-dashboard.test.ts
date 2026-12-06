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
