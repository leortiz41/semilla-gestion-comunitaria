export const fotoValida=(entrada:string):{tipo:string;datos:string}|null=>{
 const coincidencia=/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(entrada);
 if(!coincidencia)return null;
 const [,tipo,datos]=coincidencia;
 if(datos.length>280000||datos.length%4!==0)return null;
 const bytes=Buffer.from(datos,'base64');
 if(bytes.length<24||bytes.length>200000)return null;
 if(tipo==='image/png'&&!bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return null;
 if(tipo==='image/jpeg'&&!(bytes[0]===255&&bytes[1]===216&&bytes[2]===255))return null;
 if(tipo==='image/webp'&&!(bytes.subarray(0,4).toString()==='RIFF'&&bytes.subarray(8,12).toString()==='WEBP'))return null;
 return {tipo,datos};
};
export type FotoPerfil=NonNullable<ReturnType<typeof fotoValida>>;
export function datosPerfilValidos(nombre:unknown,foto:unknown):boolean{
 return typeof nombre==='string'&&nombre.trim().length<=140&&!/[<>\x00-\x1f]/.test(nombre)&&(foto===null||typeof foto==='string'&&foto.length<=280100);
}
