import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fichaFamiliaPredeterminada,normalizarFichaFamilia} from '../src/componentes/documentos/fichaFamiliaFormato.ts';
import {cargarFichaFamilia,valoresFichaFamilia} from '../src/modulos/familias/componentes/impresion-expediente/datosFichaFamilia.ts';

test('ficha predeterminada concentra los datos y admite excluir campos sensibles',()=>{
 const f=fichaFamiliaPredeterminada();
 for(const campo of ['responsables','telefono','ingresoMensual','integrantes','fotoFamilia','fotoVivienda']) assert.ok(f.campos.includes(campo));
 assert.deepEqual(f.diseno.bloques.map(b=>b.valor),f.campos);
 assert.ok(!f.campos.includes('observaciones'));
 const anterior={...f,campos:['referencia','familia','comunidad','observaciones'],diseno:undefined};
 assert.deepEqual(normalizarFichaFamilia(anterior).campos,['referencia','familia','comunidad']);
 const campos=['referencia','familia','comunidad'];
 assert.deepEqual(normalizarFichaFamilia({...f,campos,diseno:{...f.diseno,bloques:f.diseno.bloques.filter(b=>campos.includes(b.valor))}}).campos,campos);
});
test('ficha incluye solo integrantes activos, relaciones registradas e ingreso de última evaluación',()=>{
 const integrantes=[
  {primerNombre:'María',primerApellido:'López',referenteTipo:'MADRE',telefono:'9999-0000'},
  {primerNombre:'José',primerApellido:'Pérez',parentesco:'Cónyuge'},
  {primerNombre:'Ana',primerApellido:'Pérez',parentesco:'Hijo/a',fechaNacimiento:'2015-01-01'},
  {primerNombre:'Persona retirada',fechaSalida:'2021-01-01'},
 ];
 const g={codigo:'FAM-1',comunidad:'Comunidad',direccionReferencia:'Privado'};
 const perfiles=[{fechaPerfil:'2025-01-01',ingresoMensual:999},{fechaPerfil:'2026-01-01',ingresoMensual:5000,observaciones:'Privado'}];
 const v=valoresFichaFamilia(g,'Familia',integrantes,perfiles);
 assert.equal(v.responsables,'María López · Madre\nJosé Pérez · Cónyuge');
 assert.equal(v.cantidadIntegrantes,'3');assert.match(v.ingresoMensual,/5[,.]000/);
 assert.equal(v.telefono,'9999-0000');assert.ok(!JSON.stringify(v).includes('Privado'));assert.ok(!v.integrantes.includes('retirada'));assert.ok(!v.integrantes.includes('2015'));
 assert.equal(valoresFichaFamilia(g,'Familia',integrantes,[...perfiles,{fechaPerfil:'2026-02-01',ingresoMensual:null}]).ingresoMensual,'Sin registrar');
});
test('ficha firma solo la foto más reciente de las categorías seleccionadas y no solicita PDF ni brigadas',async()=>{
 const llamadas=[];
 const respuestas={
  '/f/integrantes':{integrantes:[]},'/f/perfiles':{perfiles:[]},
  '/f/documentos':{documentos:[{id:'vieja',tipoDocumento:'FOTO_FAMILIA',creadoEn:'2025-01-01'},{id:'casa',tipoDocumento:'FOTO_VIVIENDA_ACTUAL',creadoEn:'2026-01-01'},{id:'nueva',tipoDocumento:'FOTO_FAMILIA',creadoEn:'2026-01-01'},{id:'pdf',tipoDocumento:'TENENCIA_TERRENO'}]},
  '/f/documentos/nueva/descarga':{url:'https://privado.example/familia'},
 };
 const pedir=async r=>{llamadas.push(r);assert.ok(respuestas[r]);return respuestas[r];};
 const datos=await cargarFichaFamilia('f',['fotoFamilia','ingresoMensual'],pedir);
 assert.deepEqual(datos.fotos,{fotoFamilia:'https://privado.example/familia'});
 assert.deepEqual(llamadas.sort(),Object.keys(respuestas).sort());
 llamadas.length=0;
 await cargarFichaFamilia('f',['familia'],pedir);
 assert.deepEqual(llamadas,['/f/integrantes']);
});
