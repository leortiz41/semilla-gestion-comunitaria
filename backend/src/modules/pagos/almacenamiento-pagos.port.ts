import {cargarDocumentoFinancieroR2,leerDocumentoFinancieroR2,eliminarDocumentoFinancieroR2,verificarObjetoR2,r2Disponible} from '../../infrastructure/storage/r2-evidencias.service.js';
export interface AlmacenamientoPagos {
 disponible():boolean;
 cargar(clave:string,mime:string,datos:Buffer):Promise<void>;
 verificar(clave:string,mime:string):Promise<boolean>;
 leer(clave:string):Promise<{datos:Uint8Array;mime:string}>;
 eliminar(clave:string):Promise<void>;
}
export const almacenamientoPagosR2:AlmacenamientoPagos={
 disponible:r2Disponible,cargar:cargarDocumentoFinancieroR2,verificar:verificarObjetoR2,
 leer:leerDocumentoFinancieroR2,eliminar:eliminarDocumentoFinancieroR2,
};
