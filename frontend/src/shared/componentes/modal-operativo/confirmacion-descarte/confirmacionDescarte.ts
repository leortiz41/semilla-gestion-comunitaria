// La ventana nativa se pinta en la capa superior del navegador, incluso sobre otro dialog.
// No usa window.confirm ni depende del ciclo de renderizado de un módulo de negocio.
export function crearConfirmacionDescarte(decidir:(descartar:boolean)=>void){
 const dialogo=document.createElement('dialog');
 dialogo.className='semilla-confirmacion-descarte';
 dialogo.setAttribute('role','alertdialog');
 dialogo.setAttribute('aria-modal','true');
 dialogo.setAttribute('aria-labelledby','semilla-descarte-titulo');
 dialogo.setAttribute('aria-describedby','semilla-descarte-descripcion');

 const icono=document.createElement('span');
 icono.className='semilla-confirmacion-descarte__icono';
 icono.setAttribute('aria-hidden','true');
 icono.textContent='!';
 const titulo=document.createElement('h2');
 titulo.id='semilla-descarte-titulo';
 titulo.textContent='Cambios sin guardar';
 const texto=document.createElement('p');
 texto.id='semilla-descarte-descripcion';
 texto.textContent='Si salís ahora, perderás los cambios realizados. Podés seguir editando para guardarlos.';
 const acciones=document.createElement('div');
 acciones.className='semilla-confirmacion-descarte__acciones';
 const seguir=document.createElement('button');
 seguir.type='button';seguir.className='semilla-boton';seguir.dataset.variante='primario';
 seguir.setAttribute('data-modal-foco','');seguir.textContent='Seguir editando';
 const descartar=document.createElement('button');
 descartar.type='button';descartar.className='semilla-boton';descartar.dataset.variante='destructivo';
 descartar.textContent='Descartar cambios';
 seguir.addEventListener('click',()=>decidir(false));
 descartar.addEventListener('click',()=>decidir(true));
 // Cualquier cierre externo de la alerta se considera cancelación, nunca descarte.
 dialogo.addEventListener('close',()=>decidir(false));
 acciones.append(seguir,descartar);
 dialogo.append(icono,titulo,texto,acciones);
 document.body.append(dialogo);
 return dialogo;
}
