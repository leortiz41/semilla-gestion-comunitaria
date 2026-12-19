import {useEffect,useState,useRef} from 'react';
import {confirmarVinculacionTelegram,obtenerEstadoTelegram,iniciarVinculacionTelegram,guardarPreferenciaTelegram,desvincularTelegram,type EstadoTelegramPerfil} from '../../lib/api';

export default function PreferenciasNotificaciones({token}:{token:string}){
 const [codigo,setCodigo]=useState('');
 const [estado,setEstado]=useState<EstadoTelegramPerfil|null>(null);
 const [enlace,setEnlace]=useState<{url:string;vence:number}|null>(null);
 const [ocupado,setOcupado]=useState(false);
 const [error,setError]=useState('');
 const [aviso,setAviso]=useState('');
 const vigente=useRef(true);
 useEffect(()=>{
  vigente.current=true;
  return()=>{vigente.current=false;};
 },[]);
 useEffect(()=>{
  let activo=true;
  obtenerEstadoTelegram(token).then(d=>{if(activo)setEstado(d);})
   .catch(()=>{if(activo)setError('No fue posible consultar las notificaciones.');});
  return()=>{activo=false;};
 },[token]);
 useEffect(()=>{
  if(!enlace)return;
  const timer=window.setTimeout(()=>setEnlace(null),Math.max(0,enlace.vence-Date.now()));
  return()=>window.clearTimeout(timer);
 },[enlace]);
 async function ejecutar(fn:()=>Promise<void>){
  if(ocupado)return;
  setOcupado(true);setError('');setAviso('');
  try{await fn();}
  catch(e){if(vigente.current)setError(e instanceof Error?e.message:'No fue posible completar la acción.');}
  finally{if(vigente.current)setOcupado(false);}
 }
 async function actualizar(){
  const d=await obtenerEstadoTelegram(token);
  if(!vigente.current)return;
  setEstado(d);
  if(d.vinculado){setEnlace(null);setAviso('Telegram está vinculado. Puedes habilitar las notificaciones.');}
  else setAviso(d.confirmacionPendiente?'Introduce el código recibido en Telegram.':'Todavía no se ha confirmado la vinculación.');
 }
 async function iniciar(){
  const d=await iniciarVinculacionTelegram(token);
  const url=new URL(d.url);
  if(url.protocol!=='https:'||url.hostname!=='t.me'||!url.searchParams.has('start'))throw Error('Enlace de vinculación inválido.');
  if(vigente.current)setEnlace({url:url.href,vence:Date.now()+d.expiraEnSegundos*1000});
 }
 return <article className="panel-card perfil-seguridad-card perfil-notificaciones" aria-labelledby="titulo-notificaciones-perfil">
  <div><p className="eyebrow">Comunicaciones</p><h2 id="titulo-notificaciones-perfil">Notificaciones</h2>
   <p className="perfil-card__descripcion">Conecta tu cuenta de Telegram para recibir avisos de tus solicitudes de pago.</p></div>
  {error&&<p role="alert" className="notice error">{error}</p>}
  {aviso&&<p role="status" className="notice success">{aviso}</p>}
  <div className="perfil-seguridad-card__item"><span>Telegram</span><strong>{estado?estado.vinculado?'Vinculado':'Sin vincular':'Sin verificar'}</strong></div>
  {estado&&!estado.disponible&&<p role="status">El canal aún no está disponible en este ambiente.</p>}
  {estado?.vinculado?<label className="perfil-notificaciones__consentimiento">
   <input type="checkbox" checked={estado.habilitado} disabled={ocupado||(!estado.disponible&&!estado.habilitado)}
    onChange={e=>{const habilitado=e.target.checked;void ejecutar(async()=>{await guardarPreferenciaTelegram(token,habilitado);await actualizar();});}}/>
   Autorizo recibir notificaciones institucionales por Telegram.
  </label>:<button type="button" className="primary-button" disabled={ocupado||!estado?.disponible} onClick={()=>void ejecutar(iniciar)}>Vincular Telegram</button>}
  {enlace&&<div className="perfil-notificaciones__vinculo">
   <p>Abre Telegram y presiona Iniciar. El enlace es personal, de un solo uso y vence en diez minutos. No lo compartas. Luego actualiza el estado e introduce el código que recibirás en el bot.</p>
   <a className="secondary-button" href={enlace.url} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">Abrir Telegram</a>
  </div>}
  {!estado?.vinculado&&estado?.confirmacionPendiente&&<div className="perfil-notificaciones__vinculo">
   <label>Código recibido en Telegram<input autoComplete="off" maxLength={32} value={codigo} onChange={e=>setCodigo(e.target.value.trim().toLowerCase())}/></label>
   <button type="button" className="primary-button" disabled={ocupado||!estado.disponible||! /^[0-9a-f]{32}$/.test(codigo)} onClick={()=>void ejecutar(async()=>{await confirmarVinculacionTelegram(token,codigo);setCodigo('');await actualizar();})}>Confirmar vinculación</button>
  </div>}
  <div className="perfil-seguridad-card__acciones">
   <button type="button" className="secondary-button" disabled={ocupado} onClick={()=>void ejecutar(actualizar)}>{ocupado?'Procesando…':'Actualizar estado'}</button>
   {(estado?.vinculado||estado?.confirmacionPendiente||enlace)&&<button type="button" className="secondary-button" disabled={ocupado} onClick={()=>void ejecutar(async()=>{await desvincularTelegram(token);setEnlace(null);setCodigo('');await actualizar();})}>Desvincular / cancelar</button>}
  </div>
 </article>;
}
