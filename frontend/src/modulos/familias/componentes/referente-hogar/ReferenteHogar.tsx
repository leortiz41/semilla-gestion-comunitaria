import './referenteHogar.css';
export const tiposReferente = {MADRE:'Madre',PADRE:'Padre',ABUELA:'Abuela',ABUELO:'Abuelo',TUTOR:'Tutor/a',OTRO:'Otro referente'} as const;
export type TipoReferente=keyof typeof tiposReferente;
export type DatosReferente={primerNombre:string;segundoNombre:string;primerApellido:string;segundoApellido:string;ocupacion:string;telefono:string;estadoCivil:string;fechaNacimiento:string;tipo:TipoReferente};
export const referenteVacio:DatosReferente={primerNombre:'',segundoNombre:'',primerApellido:'',segundoApellido:'',ocupacion:'',telefono:'',estadoCivil:'',fechaNacimiento:'',tipo:'MADRE'};
export function SelectorTipoReferente({valor,onChange}:{valor:TipoReferente;onChange:(v:TipoReferente)=>void}){
 return <select value={valor} onChange={e=>onChange(e.target.value as TipoReferente)}>{Object.entries(tiposReferente).map(([id,nombre])=><option key={id} value={id}>{nombre}</option>)}</select>;
}
export default function ReferenteHogar({datos,onChange}:{datos:DatosReferente;onChange:(v:DatosReferente)=>void}){
 const campo=(k:keyof DatosReferente,v:string)=>onChange({...datos,[k]:v});
 return <fieldset className="familias-ficha-referente"><legend>Persona referente del hogar</legend>
  <p className="familias-nota">Se registrará también como integrante del hogar. No es necesario agregarla nuevamente.</p>
  <label>Relación con el hogar <SelectorTipoReferente valor={datos.tipo} onChange={v=>campo('tipo',v)}/></label>
  <div className="familias-campos-dos">
  <label>Primer nombre *<input required maxLength={100} value={datos.primerNombre} onChange={e=>campo('primerNombre',e.target.value)}/></label>
  <label>Segundo nombre<input maxLength={100} value={datos.segundoNombre} onChange={e=>campo('segundoNombre',e.target.value)}/></label>
  <label>Primer apellido *<input required maxLength={100} value={datos.primerApellido} onChange={e=>campo('primerApellido',e.target.value)}/></label>
  <label>Segundo apellido<input maxLength={100} value={datos.segundoApellido} onChange={e=>campo('segundoApellido',e.target.value)}/></label>
  <label>Fecha de nacimiento<input type="date" max={new Date().toISOString().slice(0,10)} value={datos.fechaNacimiento} onChange={e=>campo('fechaNacimiento',e.target.value)}/></label>
  <label>Teléfono de contacto<input type="tel" maxLength={30} value={datos.telefono} onChange={e=>campo('telefono',e.target.value)}/></label>
  <label>Estado civil<input maxLength={30} value={datos.estadoCivil} onChange={e=>campo('estadoCivil',e.target.value)}/></label>
  <label>Ocupación<input maxLength={120} value={datos.ocupacion} onChange={e=>campo('ocupacion',e.target.value)}/></label></div>
 </fieldset>;
}
