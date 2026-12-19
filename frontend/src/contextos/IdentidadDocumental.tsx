import {createContext,useContext} from 'react';
type Identidad={institucion:string;color?:string;logo?:string|null;pdfPortada?:string|null;emisor:string;lema?:string;papel?:'A4'|'LETTER'|'LEGAL';orientacion?:'portrait'|'landscape';margenMm?:number};
const Contexto=createContext<Identidad|null>(null);
export const IdentidadDocumentalProvider=Contexto.Provider;
export function useIdentidadDocumental(){return useContext(Contexto);}
