import Boton from '../../../shared/componentes/boton/Boton';
import SelectorBuscable from '../SelectorBuscable';
import type {useFlujoPagos} from '../hooks/useFlujoPagos';
import {dinero} from '../utilidades/formatoFinanciero';
export default function FormularioSolicitud({flujo}:{flujo:ReturnType<typeof useFlujoPagos>}){
 const {opciones,solicitud,setSolicitud,destinatarios,guardando,setFormulario,enviarSolicitud}=flujo;
 if(!opciones)return null;
 return <form onSubmit={e=>void enviarSolicitud(e)}>
    <SelectorBuscable etiqueta="Proyecto *" valor={solicitud.proyectoId}
     opciones={opciones.proyectos.map(p=>({id:p.id,nombre:p.nombre+' · presupuesto '+dinero(p.presupuesto)}))}
     alCambiar={proyectoId=>setSolicitud({...solicitud,proyectoId,destinatarioId:''})}
     placeholder="Seleccionar proyecto" vacio="No hay proyectos disponibles en esta organización."/>
    <label>¿A quién se pagará? *<select value={solicitud.destinatarioTipo} onChange={e=>setSolicitud({...solicitud,destinatarioTipo:e.target.value,destinatarioId:''})}>
     <option value="PROVEEDOR">Proveedor o contratista registrado</option><option value="PERSONAL">Trabajador contratado para el proyecto</option>
    </select></label>
    <SelectorBuscable etiqueta="Beneficiario del pago *" valor={solicitud.destinatarioId}
     opciones={destinatarios} alCambiar={destinatarioId=>setSolicitud({...solicitud,destinatarioId})}
     placeholder={solicitud.destinatarioTipo==='PROVEEDOR'?'Buscar o seleccionar proveedor':'Buscar trabajador contratado'}
     ayuda={solicitud.destinatarioTipo==='PROVEEDOR'?`${destinatarios.length} proveedores o contratistas activos disponibles. Pulsa el campo para ver la lista.`:undefined}
     vacio={solicitud.destinatarioTipo==='PERSONAL'
      ?(!solicitud.proyectoId?'Primero seleccioná un proyecto.':'No hay trabajadores contratados activos para este proyecto. Usá «+ Contratar personal» o cambiá a «Proveedor o contratista registrado».')
      :'No hay proveedores activos registrados en esta organización. Registralos en la pestaña Proveedores y contratistas.'}/> 
    <label>Concepto del pago *<input required maxLength={400} placeholder="Ej. Primer avance de construcción" value={solicitud.concepto} onChange={e=>setSolicitud({...solicitud,concepto:e.target.value})}/></label>
    <label>Monto solicitado (L) *<input required type="number" min=".01" step=".01" value={solicitud.monto} onChange={e=>setSolicitud({...solicitud,monto:e.target.value})}/></label>
    <p className="pagos-nota">La solicitud no se paga automáticamente. COORDINADOR o ADMINISTRADOR deberá revisarla y verificar el presupuesto.</p>
    <div className="pagos-flujo__acciones"><Boton variante="primario" disabled={guardando||!solicitud.proyectoId||!destinatarios.some(d=>d.id===solicitud.destinatarioId)} type="submit">Enviar solicitud</Boton><Boton variante="secundario" type="button" onClick={()=>setFormulario(null)}>Cancelar</Boton></div>
   </form>;
}
