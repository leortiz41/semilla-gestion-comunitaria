import {useState,type FormEvent} from 'react';
import {solicitarRecuperacion,restablecerContrasena} from '../../../lib/api';

export default function RecuperarContrasena({token,correoInicial,alVolver}:{token:string|null;correoInicial:string;alVolver:()=>void}) {
 const [correo,setCorreo]=useState(correoInicial);
 const [nueva,setNueva]=useState('');
 const [confirmacion,setConfirmacion]=useState('');
 const [visible,setVisible]=useState(false);
 const [ocupado,setOcupado]=useState(false);
 const [error,setError]=useState('');
 const [mensaje,setMensaje]=useState('');
 const restablecer=token!==null;
 async function enviar(event:FormEvent<HTMLFormElement>) {
  event.preventDefault();setError('');
  if(restablecer&&nueva!==confirmacion){setError('Las contraseñas no coinciden.');return;}
  setOcupado(true);
  try {
   if(restablecer) {
    await restablecerContrasena(token,nueva);
    setNueva('');setConfirmacion('');
    setMensaje('Contraseña actualizada. Ya puedes iniciar sesión con tu nueva contraseña. Las sesiones anteriores fueron cerradas.');
   } else {
    const result=await solicitarRecuperacion(correo.trim());
    setMensaje(result.message);
   }
  } catch(e) {setError(e instanceof Error?e.message:'No fue posible completar la solicitud.');}
  finally {setOcupado(false);}
 }
 return <section className="auth-layout">
  <div className="auth-copy">
   <h1 className="auth-title">{restablecer?'Elige una nueva contraseña':'Recupera tu acceso'}</h1>
   <p>{restablecer?'Protege tu cuenta con una contraseña que no utilices en otros servicios.':'Te enviaremos instrucciones al correo registrado en SEMILLA si tu cuenta está habilitada para recibirlas.'}</p>
   <button className="text-button" type="button" disabled={ocupado} onClick={alVolver}>← Volver a iniciar sesión</button>
  </div>
  <form className="auth-card" method="post" onSubmit={enviar}>
   <h2>{restablecer?'Restablecer contraseña':'Recuperar contraseña'}</h2>
   {error&&<div role="alert" className="notice error">{error}</div>}
   {mensaje?<><div role="status" className="notice success">{mensaje}</div><button className="primary-button full" type="button" onClick={alVolver}>Volver a iniciar sesión</button></>:<>
    {restablecer?<><label>Nueva contraseña<input type={visible?'text':'password'} autoComplete="new-password" value={nueva} minLength={12} maxLength={256} onChange={e=>setNueva(e.target.value)} required/></label>
     <label>Confirmar contraseña<input type={visible?'text':'password'} autoComplete="new-password" value={confirmacion} minLength={12} maxLength={256} onChange={e=>setConfirmacion(e.target.value)} required/></label>
     <button className="text-button" type="button" onClick={()=>setVisible(!visible)}>{visible?'Ocultar contraseñas':'Mostrar contraseñas'}</button>
     <p className="form-help">Al menos 12 caracteres, con mayúsculas, minúsculas y números.</p></>:
     <label>Correo electrónico<input type="email" autoComplete="email" value={correo} maxLength={150} onChange={e=>setCorreo(e.target.value)} required placeholder="usuario@organizacion.org"/></label>}
    <button className="primary-button full" type="submit" disabled={ocupado}>{ocupado?'Procesando…':restablecer?'Guardar nueva contraseña':'Enviar enlace de recuperación'}</button>
   </>}
   <p className="form-help"><a href="/ayuda/index.html#acceso" target="_blank" rel="noopener noreferrer">¿Necesitas ayuda para ingresar?</a></p>
  </form>
 </section>;
}
