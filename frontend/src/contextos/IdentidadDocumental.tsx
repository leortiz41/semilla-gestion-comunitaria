import {createContext,useContext} from 'react';
type Identidad={institucion:string;logo?:string|null;emisor:string};
const Contexto=createContext<Identidad|null>(null);
export const IdentidadDocumentalProvider=Contexto.Provider;
export function useIdentidadDocumental(){return useContext(Contexto);}
