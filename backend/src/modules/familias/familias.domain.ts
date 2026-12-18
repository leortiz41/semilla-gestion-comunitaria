/** Validación de campos conservada de las rutas previas. */
export function camposFamilia(entrada: unknown) {
  const v = entrada && typeof entrada === 'object' && !Array.isArray(entrada)
    ? entrada as Record<string, unknown> : {};
  const texto = (clave: string, limite: number, obligatorio = false): string | null => {
    const valor = v[clave];
    if (valor === null || valor === undefined || valor === '') return obligatorio ? null : '';
    return typeof valor === 'string' && valor.trim().length <= limite ? valor.trim() : null;
  };
  return {
    comunidadId: texto('comunidadId', 36, true),
    nombreReferencia: texto('nombreReferencia', 180, true),
    numeroCasa: texto('numeroCasa', 30),
    direccionReferencia: texto('direccionReferencia', 1200),
  };
}


export type DatosFamilia = ReturnType<typeof camposFamilia>;

export const TIPOS_REFERENTE = ['MADRE','PADRE','ABUELA','ABUELO','TUTOR','OTRO'] as const;
export type TipoReferente = typeof TIPOS_REFERENTE[number];
export function tipoReferente(valor:unknown):TipoReferente|null {
  return TIPOS_REFERENTE.includes(valor as TipoReferente) ? valor as TipoReferente : null;
}
export function datosReferente(entrada:unknown) {
  if (!entrada || typeof entrada !== 'object' || Array.isArray(entrada)) return null;
  const v=entrada as Record<string,unknown>;
  const campo=(k:string,max:number,obligatorio=false)=>{
    const valor=v[k];
    if(valor==null||valor==='')return obligatorio?null:'';
    if(typeof valor!=='string')return null;
    const texto=valor.trim().replace(/\s+/g,' ');
    return texto.length<=max&&(!obligatorio||texto.length>0)?texto:null;
  };
  const primerNombre=campo('primerNombre',100,true), segundoNombre=campo('segundoNombre',100),
    primerApellido=campo('primerApellido',100,true), segundoApellido=campo('segundoApellido',100),
    ocupacion=campo('ocupacion',120), telefono=campo('telefono',30), estadoCivil=campo('estadoCivil',30), fechaNacimiento=campo('fechaNacimiento',10), tipo=tipoReferente(v.tipo);
  if(!primerNombre||!primerApellido||segundoNombre===null||segundoApellido===null||ocupacion===null||telefono===null||estadoCivil===null||fechaNacimiento===null||!tipo)return null;
  if(fechaNacimiento&&(!/^\d{4}-\d{2}-\d{2}$/.test(fechaNacimiento)||Number.isNaN(Date.parse(fechaNacimiento))||new Date(fechaNacimiento).toISOString().slice(0,10)!==fechaNacimiento||fechaNacimiento>new Date().toISOString().slice(0,10)))return null;
  return {primerNombre,segundoNombre,primerApellido,segundoApellido,ocupacion,telefono,estadoCivil,fechaNacimiento:fechaNacimiento||null,tipo};
}
export type DatosReferente=NonNullable<ReturnType<typeof datosReferente>>;
export function filtrosFamilia(entrada:Record<string,unknown>) {
  const q=entrada.q??'', campo=entrada.campo??'todos', estado=entrada.estado??'activas', comunidad=entrada.comunidadId??'', pagina=entrada.pagina??'1';
  if(typeof q!=='string'||q.length>420||typeof campo!=='string'||!['todos','referente','apellido','integrante','codigo'].includes(campo)||typeof estado!=='string'||!['activas','inactivas','todas'].includes(estado)||typeof comunidad!=='string'||(comunidad&&!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(comunidad))||typeof pagina!=='string'||!/^\d{1,6}$/.test(pagina)||Number(pagina)<1)return null;
  const tokens=q.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim().split(/\s+/).filter(Boolean);
  return {tokens,campo,estado,comunidad:comunidad||null,pagina:Number(pagina),limite:24};
}
export type FiltrosFamilia=NonNullable<ReturnType<typeof filtrosFamilia>>;
