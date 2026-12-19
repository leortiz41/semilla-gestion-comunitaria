export const categoriasFoto=['FOTO_FAMILIA','FOTO_VIVIENDA_ACTUAL'] as const;
export function esFotoExpediente(codigo:string){return (categoriasFoto as readonly string[]).includes(codigo);}
export function validarArchivoExpediente(archivo:{size:number;type:string},categoria:string):string|null{
 if(!archivo.size||archivo.size>10*1024*1024)return 'Seleccioná un archivo de hasta 10 MB.';
 const mimes=esFotoExpediente(categoria)?['image/jpeg','image/png','image/webp']:['application/pdf'];
 return mimes.includes(archivo.type)?null:'Formato de archivo no permitido.';
}
