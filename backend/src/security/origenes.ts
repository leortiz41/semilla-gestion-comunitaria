/** Política cerrada por defecto; no acepta comodines ni origen null. */
export function origenesPermitidos(valor:string|undefined,produccion:boolean):Set<string>{
 const candidatos=valor?.split(',').map(v=>v.trim()).filter(Boolean) ?? [];
 if(!produccion)candidatos.push('http://localhost:5173','http://127.0.0.1:5173','http://localhost:4173','http://127.0.0.1:4173');
 const origenes=new Set<string>();
 for(const candidato of candidatos){
  try{
   const url=new URL(candidato);
   if((url.protocol==='https:'||(!produccion&&url.protocol==='http:'))&&
      !url.username&&!url.password&&url.pathname==='/'&&!url.search&&!url.hash)origenes.add(url.origin);
  }catch{/* Una entrada inválida nunca amplía el acceso. */}
 }
 return origenes;
}
export function origenPermitido(origen:string|undefined,permitidos:Set<string>):boolean{
 return origen===undefined||permitidos.has(origen);
}
