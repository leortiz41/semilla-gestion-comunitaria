export function listaPermisosValida(valor:unknown):valor is string[]{return Array.isArray(valor)&&valor.length<=250&&valor.every(p=>typeof p==='string'&&p.length<=100)&&new Set(valor).size===valor.length;}
export function rolRestringible(nombre:unknown):nombre is string{return typeof nombre==='string'&&['COORDINADOR','CAMPO','FINANZAS','DONANTE'].includes(nombre);}
