const camposSecretos=/password|contrasena|contraseña|hash|token|secret|credencial|authorization|cookie|api.?key|rtn|dni|identidad|cuenta.?bancaria|numero.?cuenta|firma|documento.?identidad|telefono|email|correo|direccion|direccion_ip|agente_usuario/i;
export function redactar(valor:unknown,nivel=0):unknown {
 if(nivel>7)return '[Contenido resumido]';
 if(valor===null||typeof valor==='number'||typeof valor==='boolean')return valor;
 if(typeof valor==='string')return valor.length>400?valor.slice(0,400)+'…':valor;
 if(Array.isArray(valor))return valor.slice(0,40).map(item=>redactar(item,nivel+1));
 if(typeof valor==='object')return Object.fromEntries(Object.entries(valor as Record<string,unknown>)
  .slice(0,80).map(([nombreCampo,valorCampo])=>[nombreCampo,camposSecretos.test(nombreCampo)?'[REDACTADO]':redactar(valorCampo,nivel+1)]));
 return undefined;
}
export function fecha(valor:unknown):string|null{
 if(typeof valor!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(valor))return null;
 const fechaConsulta=new Date(valor+'T00:00:00Z');
 return Number.isNaN(fechaConsulta.getTime())||fechaConsulta.toISOString().slice(0,10)!==valor?null:valor;
}
export function parametros(filtros:Record<string,unknown>){
 const desde=fecha(filtros.desde),hasta=fecha(filtros.hasta);
 if((filtros.desde&&!desde)||(filtros.hasta&&!hasta)||(desde&&hasta&&desde>hasta))throw Error('RANGO');
 const usuario=typeof filtros.usuario==='string'&&/^[a-f0-9-]{36}$/i.test(filtros.usuario)?filtros.usuario:null;
 if(filtros.usuario&&!usuario)throw Error('USUARIO');
 const accion=typeof filtros.accion==='string'?filtros.accion.trim().slice(0,80):'';
 const entidad=typeof filtros.entidad==='string'?filtros.entidad.trim().slice(0,80):'';
 if((accion&&!/^[A-Z0-9_]+$/.test(accion))||(entidad&&!/^[a-z0-9_]+$/.test(entidad)))throw Error('FILTRO');
 const condiciones=['u.organizacion_id=$1'];
 const args:unknown[]=[];
 if(desde){args.push(desde);condiciones.push('b.creado_en >= $'+(args.length+1)+'::date');}
 if(hasta){args.push(hasta);condiciones.push("b.creado_en < ($"+(args.length+1)+"::date + interval '1 day')");}
 if(usuario){args.push(usuario);condiciones.push('b.usuario_id=$'+(args.length+1));}
 if(accion){args.push(accion);condiciones.push('b.accion=$'+(args.length+1));}
 if(entidad){args.push(entidad);condiciones.push('b.nombre_entidad=$'+(args.length+1));}
 return {condiciones:condiciones.join(' AND '),args};
}
export const presentar=(registroAuditoria:Record<string,unknown>)=>({
 id:registroAuditoria.id,accion:registroAuditoria.accion,entidad:registroAuditoria.entidad,entidadId:registroAuditoria.entidadId,
 fecha:registroAuditoria.fecha,usuario:registroAuditoria.usuario,usuarioId:registroAuditoria.usuarioId,
 antes:redactar(registroAuditoria.antes),despues:redactar(registroAuditoria.despues),
});
export function csvCampo(valorCampo:unknown){
 const texto=String(valorCampo??'').replace(/\r|\n/g,' ').slice(0,500);
 const seguro=/^[=+@\-\t]/.test(texto)?'\''+texto:texto;
 return '"'+seguro.replace(/"/g,'""')+'"';
}
