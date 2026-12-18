import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cargarDatosExpediente} from '../src/modulos/familias/componentes/impresion-expediente/datosExpediente.ts';

const respuestas={
 '/f/integrantes':{integrantes:[{id:'i1'},{id:'i2',fechaSalida:'2025-01-01'}]},
 '/f/perfiles':{perfiles:[{id:'p1'},{id:'p2'}]},
 '/f/documentos':{documentos:[{id:'pdf',tipoDocumento:'TENENCIA_TERRENO'},{id:'foto',tipoDocumento:'FOTO_FAMILIA'},{id:'casa',tipoDocumento:'FOTO_VIVIENDA_ACTUAL'}]},
 '/documentos/categorias':{categorias:[{codigo:'TENENCIA_TERRENO',nombre:'Terreno'}]},
 '/f/perfiles/p1/brigadas':{brigadas:[{id:'b1',asignada:true},{id:'b2',asignada:false}]},
 '/f/perfiles/p2/brigadas':{brigadas:[]},
 '/f/documentos/foto/descarga':{url:'https://privado.example/foto'},
 '/f/documentos/casa/descarga':{url:'https://privado.example/casa'},
};
test('Impresión reúne todas las secciones aunque no estén abiertas y solo firma las fotos',async()=>{
 const llamadas=[];
 const datos=await cargarDatosExpediente('f',async ruta=>{llamadas.push(ruta);assert.ok(respuestas[ruta]);return respuestas[ruta];});
 assert.deepEqual(llamadas.sort(),Object.keys(respuestas).sort());
 assert.equal(datos.integrantes.length,2);
 assert.equal(datos.evaluaciones.length,2);
 assert.deepEqual(datos.evaluaciones[0].brigadas,[{id:'b1',asignada:true}]);
 assert.equal(datos.documentos.length,3);
 assert.deepEqual(datos.fotos.map(f=>f.documento.id),['foto','casa']);
});
test('Impresión no emite ficha incompleta si faltan datos o acceso a una fotografía',async()=>{
 await assert.rejects(cargarDatosExpediente('f',async ruta=>{if(ruta.endsWith('/descarga'))throw Error('Sin acceso');return respuestas[ruta];}),/Sin acceso/);
 await assert.rejects(cargarDatosExpediente('f',async ruta=>ruta.endsWith('/descarga')?{url:'http://privado.example'}:respuestas[ruta]),/no seguro/);
});
