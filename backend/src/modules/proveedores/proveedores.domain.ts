export const tiposBase=[
  {codigo:'PROVEEDOR',nombre:'Proveedor',descripcion:'Suministra materiales, alimentos, equipos u otros bienes.'},
  {codigo:'CONTRATISTA',nombre:'Contratista',descripcion:'Realiza una obra o actividad contratada, por ejemplo construcción.'},
  {codigo:'SERVICIOS',nombre:'Servicios',descripcion:'Brinda transporte, mantenimiento, logística u otros servicios.'},
  {codigo:'PROFESIONAL',nombre:'Profesional independiente',descripcion:'Presta servicios técnicos, profesionales o de consultoría.'},
];

export function validarProveedor(entradaProveedor:unknown){
  const datosProveedor=entradaProveedor && typeof entradaProveedor==='object' && !Array.isArray(entradaProveedor)?entradaProveedor as Record<string,unknown>:{};
  const campo=(nombre:string,longitudMaxima:number)=>datosProveedor[nombre] == null?'':typeof datosProveedor[nombre]==='string'&&datosProveedor[nombre].trim().length<=longitudMaxima?datosProveedor[nombre].trim():null;
  return {nombre:campo('nombre',180),tipo:campo('tipo',30),categoria:campo('categoria',100),
    rtn:campo('rtn',30),propietario:campo('propietario',180),direccion:campo('direccion',1000),
    telefono:campo('telefono',60),email:campo('email',180),observaciones:campo('observaciones',2000)};
}

export type DatosProveedor=ReturnType<typeof validarProveedor>;
export function datosValidos(d:DatosProveedor):boolean{
 return !!d.nombre&&!!d.tipo&&[d.categoria,d.rtn,d.propietario,d.direccion,d.telefono,d.email,d.observaciones].every(v=>v!==null)&&(!d.email||/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email));
}
export function tipoBaseDuplicado(nombre:string){return tiposBase.some(t=>t.nombre.toLocaleLowerCase('es')===nombre.toLocaleLowerCase('es'));}
