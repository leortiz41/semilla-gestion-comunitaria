import {esUuid} from '../../domain/expediente.js';
export function datosIntegrante(datosSolicitud: Record<string,unknown>) {
  const obligatorio=(clave:string)=>typeof datosSolicitud[clave]==='string'?(datosSolicitud[clave] as string).trim():'';
  const opcional=(clave:string)=>datosSolicitud[clave]==null?'':obligatorio(clave);
  const contacto=(clave:string)=>datosSolicitud[clave]===undefined?null:typeof datosSolicitud[clave]==='string'?(datosSolicitud[clave] as string).trim():undefined;
  return {
    telefono:contacto('telefono'),estadoCivil:contacto('estadoCivil'),
    primerNombre:obligatorio('primerNombre'),segundoNombre:opcional('segundoNombre'),
    primerApellido:obligatorio('primerApellido'),segundoApellido:opcional('segundoApellido'),
    ocupacion:opcional('ocupacion'),parentescoId:datosSolicitud.parentescoId||null,
    fechaNacimiento:datosSolicitud.fechaNacimiento||null,esJefeHogar:datosSolicitud.esJefeHogar,
    asisteEscuela:datosSolicitud.asisteEscuela??null,gradoEstudioId:datosSolicitud.gradoEstudioId||null,
  };
}
export function validarIntegrante(integranteValidado:ReturnType<typeof datosIntegrante>) {
  return !!integranteValidado.primerNombre && !!integranteValidado.primerApellido &&
    [integranteValidado.primerNombre,integranteValidado.primerApellido,integranteValidado.segundoNombre,integranteValidado.segundoApellido].every(nombreIntegrante=>nombreIntegrante.length<=100) &&
    integranteValidado.ocupacion.length<=120 &&
    [integranteValidado.telefono,integranteValidado.estadoCivil].every(v=>v===null||(typeof v==='string'&&v.length<=30)) &&
    (integranteValidado.parentescoId===null || esUuid(integranteValidado.parentescoId)) &&
    (integranteValidado.gradoEstudioId===null || esUuid(integranteValidado.gradoEstudioId)) &&
    (integranteValidado.fechaNacimiento===null || (typeof integranteValidado.fechaNacimiento==='string' && /^\d{4}-\d{2}-\d{2}$/.test(integranteValidado.fechaNacimiento))) &&
    typeof integranteValidado.esJefeHogar==='boolean' &&
    (integranteValidado.asisteEscuela===null || typeof integranteValidado.asisteEscuela==='boolean') &&
    (integranteValidado.asisteEscuela!==false || integranteValidado.gradoEstudioId===null);
}

