export function parametrosBusquedaFamilias(datos:{q:string;campo:string;estado:string;comunidadId:string;pagina:number}){
 return new URLSearchParams({q:datos.q.trim(),campo:datos.campo,estado:datos.estado,comunidadId:datos.comunidadId,pagina:String(datos.pagina)});
}
export function parametrosPosibleDuplicado(referente:{primerNombre:string;segundoNombre:string;primerApellido:string;segundoApellido:string},comunidadId:string){
 const q=[referente.primerNombre,referente.segundoNombre,referente.primerApellido,referente.segundoApellido].map(v=>v.trim()).filter(Boolean).join(' ');
 return parametrosBusquedaFamilias({q,campo:'todos',estado:'todas',comunidadId,pagina:1});
}
