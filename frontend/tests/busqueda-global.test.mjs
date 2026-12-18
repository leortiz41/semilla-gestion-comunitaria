import {test} from 'node:test';
import assert from 'node:assert/strict';
import {filtrarModulos,siguienteIndice,consultaRegistrosValida} from '../src/componentes/estructura/buscador-global/busquedaGlobal.ts';
import {opcionesVisibles} from '../src/tipos/opcionesNavegacion.ts';

test('Buscador global: módulos por permiso y búsqueda sin tildes',()=>{
 const base={esDonante:false,esSuperadministrador:false,puedeGestionarDonantes:false,permisos:['proyectos.ver','auditoria.ver']};
 const modulos=opcionesVisibles(base);
 assert.deepEqual(filtrarModulos(modulos,' AUDITORIA ').map(x=>x.seccion),['auditoria']);
 assert.deepEqual(filtrarModulos(modulos,'impacto mapa').map(x=>x.seccion),['mapa-impacto']);
 assert.deepEqual(filtrarModulos(modulos,'familias'),[]);
 assert.deepEqual(opcionesVisibles({...base,esDonante:true}).map(x=>x.clave),['proyectos']);
 assert.deepEqual(opcionesVisibles({...base,esSuperadministrador:true}).map(x=>x.clave),['plataforma']);
});
test('Buscador global: navegación cíclica y validación de consultas',()=>{
 assert.equal(siguienteIndice(0,-1,5),4);assert.equal(siguienteIndice(4,1,5),0);assert.equal(siguienteIndice(0,1,0),0);
 assert.equal(consultaRegistrosValida('FAM-4'),true);assert.equal(consultaRegistrosValida('María'),true);
 for(const q of ['a','%','x'.repeat(81),'a b c d e f g h i'])assert.equal(consultaRegistrosValida(q),false);
});
