import Boton from '../../../shared/componentes/boton/Boton';
import SelectorBuscable from '../SelectorBuscable';
import type {useFlujoPagos} from '../hooks/useFlujoPagos';

export default function FormularioContratacion({flujo}:{flujo:ReturnType<typeof useFlujoPagos>}){
 const {opciones,contrato,setContrato,guardando,setFormulario,enviarContrato}=flujo;
 if(!opciones)return null;
 return <form onSubmit={e=>void enviarContrato(e)}>
    <SelectorBuscable etiqueta="Proyecto *" valor={contrato.proyectoId}
     opciones={opciones.proyectos.map(p=>({id:p.id,nombre:p.nombre}))}
     alCambiar={proyectoId=>setContrato({...contrato,proyectoId})}
     placeholder="Seleccionar proyecto" vacio="No hay proyectos disponibles en esta organización."/>
    <label>Primer nombre *<input required maxLength={100} value={contrato.primerNombre} onChange={e=>setContrato({...contrato,primerNombre:e.target.value})}/></label>
    <label>Primer apellido *<input required maxLength={100} value={contrato.primerApellido} onChange={e=>setContrato({...contrato,primerApellido:e.target.value})}/></label>
    <label>Cargo u oficio *<input required maxLength={120} placeholder="Ej. Maestro de obra" value={contrato.cargo} onChange={e=>setContrato({...contrato,cargo:e.target.value})}/></label>
    <label>Tipo de contrato *<input required maxLength={80} value={contrato.tipoContrato} onChange={e=>setContrato({...contrato,tipoContrato:e.target.value})}/></label>
    <label>Valor pactado (L) *<input required type="number" min=".01" step=".01" value={contrato.valorContrato} onChange={e=>setContrato({...contrato,valorContrato:e.target.value})}/></label>
    <div className="pagos-flujo__acciones"><Boton variante="primario" disabled={guardando} type="submit">Guardar contratación</Boton><Boton variante="secundario" type="button" onClick={()=>setFormulario(null)}>Cancelar</Boton></div>
   </form>;
}
