import Boton, { type VarianteBoton } from '../../../shared/componentes/boton/Boton';
type Accion='registrar'|'documentos'|'confirmar'|'revisar'|'detalle'|'descargar'|'eliminar';
const variantes:Record<Accion,VarianteBoton>={registrar:'primario',documentos:'documental',confirmar:'primario',revisar:'advertencia',detalle:'informativo',descargar:'documental',eliminar:'destructivo'};
const rutas:Record<Accion,string>={registrar:'M12 5v14M5 12h14',documentos:'M3 7h7l2 2h9v11H3z M3 7V4h7l2 3h7v2',confirmar:'m5 12 4 4L19 6',revisar:'M9 5H5v16h14V5h-4 M9 3h6v4H9z M8 13l3 3 5-5',detalle:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',descargar:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',eliminar:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7'};
export default function BotonAccion({accion,etiqueta,disabled,onClick}:{accion:Accion;etiqueta:string;disabled?:boolean;onClick:()=>void}){
 return <Boton variante={variantes[accion]} type="button" className={'pagos-accion pagos-accion--'+accion} disabled={disabled} onClick={onClick} title={etiqueta}><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={rutas[accion]}/></svg><span>{etiqueta}</span></Boton>;
}
