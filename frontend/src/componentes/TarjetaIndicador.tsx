import type { ReactNode } from 'react';
import '../estilos/componentes/tarjetaIndicador.css';

export type TonoIndicador = 'naranja'|'verde'|'azul'|'marron';
export default function TarjetaIndicador({etiqueta,valor,detalle,tono='verde',icono,negativo=false,children}:{
 etiqueta:string;valor:ReactNode;detalle?:ReactNode;tono?:TonoIndicador;icono?:ReactNode;negativo?:boolean;children?:ReactNode;
}){
 return <article className="tarjeta-indicador" data-tono={tono}>
 <div className="tarjeta-indicador__cabecera"><span>{etiqueta}</span>{icono&&<span className="tarjeta-indicador__icono" aria-hidden="true">{icono}</span>}</div>
 <strong className={'tarjeta-indicador__valor'+(negativo?' tarjeta-indicador__valor--negativo':'')}>{valor}</strong>
 {children}
 {detalle!=null&&<p className="tarjeta-indicador__detalle">{detalle}</p>}
 </article>;
}
