// Adaptador de infraestructura: nunca registra el token, chat ID ni cuerpo de respuesta.
export type ResultadoTelegram =
 | {estado:'ACEPTADA'; proveedorMensajeId:string}
 | {estado:'REINTENTAR'; error:string; retryAfterSeconds?:number}
 | {estado:'FALLIDA'; error:string}
 | {estado:'DESHABILITADA'};

export async function enviarTelegram(chatId:string,mensaje:string):Promise<ResultadoTelegram>{
 const token=process.env.TELEGRAM_BOT_TOKEN?.trim();
 if(process.env.TELEGRAM_ENABLED!=='true'||!token)return {estado:'DESHABILITADA'};
 if(!/^[1-9][0-9]{0,15}$/.test(chatId)||!mensaje.trim()||mensaje.length>4000)
  return {estado:'FALLIDA',error:'TELEGRAM_ENTRADA_INVALIDA'};
 try{
  const respuesta=await fetch('https://api.telegram.org/bot'+token+'/sendMessage',{
   method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({chat_id:chatId,text:mensaje,protect_content:true}),
   signal:AbortSignal.timeout(8000),
  });
  const datos=await respuesta.json() as {ok?:boolean;result?:{message_id?:number};parameters?:{retry_after?:number}};
  if(respuesta.ok&&datos.ok===true&&Number.isSafeInteger(datos.result?.message_id))
   return {estado:'ACEPTADA',proveedorMensajeId:String(datos.result!.message_id)};
  if(respuesta.status===429){
   const segundos=datos.parameters?.retry_after;
   return {estado:'REINTENTAR',error:'TELEGRAM_LIMITE',retryAfterSeconds:typeof segundos==='number'&&Number.isFinite(segundos)?Math.max(1,Math.ceil(segundos)):60};
  }
  if(respuesta.status>=500)return {estado:'REINTENTAR',error:'TELEGRAM_PROVEEDOR'};
  return {estado:'FALLIDA',error:'TELEGRAM_RECHAZADO'};
 }catch{
  return {estado:'REINTENTAR',error:'TELEGRAM_RED_O_TIMEOUT'};
 }
}
