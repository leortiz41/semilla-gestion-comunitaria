const color=(valorColor:unknown)=>typeof valorColor==='string'&&/^#[0-9a-fA-F]{6}$/.test(valorColor);
const texto=(valorTexto:unknown,longitudMaxima:number)=>typeof valorTexto==='string'&&valorTexto.length<=longitudMaxima&&!/[<>\x00-\x08\x0B\x0C\x0E-\x1F]/.test(valorTexto);
const formatoLogo=(tipo:string,datos:string)=>{
 if(!['image/png','image/jpeg','image/webp'].includes(tipo)||datos.length>280000||
  !/^[A-Za-z0-9+/]+={0,2}$/.test(datos)||datos.length%4!==0)return false;
 const bytes=Buffer.from(datos,'base64');
 if(bytes.length>210000||bytes.length<20)return false;
 if(tipo==='image/png')return bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
 if(tipo==='image/jpeg')return bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
 return bytes.subarray(0,4).toString()==='RIFF'&&bytes.subarray(8,12).toString()==='WEBP';
};
// El navegador normaliza la portada a JPEG. Limitar bytes y dimensiones
// también en la API para clientes que no pasan por el editor.
function portadaValida(valor: unknown) {
 if (valor === null || valor === undefined) return true;
 const prefijo='data:image/jpeg;base64,';
 if(typeof valor !== 'string'||valor.length>560023||!valor.startsWith(prefijo))return false;
 const datos=valor.slice(prefijo.length);
 const bytes=Buffer.from(datos,'base64');
 if(bytes.length<32||bytes.toString('base64')!==datos||bytes.readUInt16BE(0)!==0xffd8||
    bytes.readUInt16BE(bytes.length-2)!==0xffd9)return false;
 let marco=false;
 for(let i=2;i+4<bytes.length;){
  if(bytes[i]!==0xff)return false;
  const marca=bytes[i+1], largo=bytes.readUInt16BE(i+2);
  if(largo<2||i+2+largo>=bytes.length)return false;
  if(marca===0xc0||marca===0xc2){
   if(marco||largo<11)return false;
   const alto=bytes.readUInt16BE(i+5),ancho=bytes.readUInt16BE(i+7);
   if(!alto||!ancho||alto>1600||ancho>1600)return false;
   marco=true;
  }
  if(marca===0xda)return marco&&largo>=8&&i+2+largo<bytes.length-2;
  i+=2+largo;
 }
 return false;
}
export const respuesta=(datosInstitucion:Record<string,unknown>)=>({
 organizacionId:datosInstitucion.organizacionId,
 nombrePublico:datosInstitucion.nombrePublico||datosInstitucion.nombreOrganizacion,
 lema:datosInstitucion.lema||'Recursos que generan desarrollo',
 bienvenidaTitulo:datosInstitucion.bienvenidaTitulo||'Bienvenido a Semilla',
 bienvenidaTexto:datosInstitucion.bienvenidaTexto||'Gestioná tus iniciativas y conocé su impacto comunitario.',
 colorPrimario:datosInstitucion.colorPrimario||'#2D7545',
 colorSecundario:datosInstitucion.colorSecundario||'#D98B36',
 colorFondo:datosInstitucion.colorFondo||'#F5F8F2',
 logo:datosInstitucion.logoBase64&&datosInstitucion.logoTipo?'data:'+datosInstitucion.logoTipo+';base64,'+datosInstitucion.logoBase64:null,
 pdfPortada:datosInstitucion.pdfPortada??null,
 pdfPapel:datosInstitucion.pdfPapel||'A4',pdfOrientacion:datosInstitucion.pdfOrientacion||'portrait',
 pdfMargenMm:datosInstitucion.pdfMargenMm??18,
 pdfMostrarLogo:datosInstitucion.pdfMostrarLogo??true,pdfMostrarLema:datosInstitucion.pdfMostrarLema??true,
});
export interface DatosConfiguracion {pdfPortada?:string|null;nombrePublico:string;lema:string;bienvenidaTitulo:string;bienvenidaTexto:string;colorPrimario:string;colorSecundario:string;colorFondo:string;pdfPapel:string;pdfOrientacion:string;pdfMargenMm:number;pdfMostrarLogo:boolean;pdfMostrarLema:boolean;logo?:string|null}
export function validarConfiguracion(entrada: any){
 const datosConfiguracion=entrada||{};
 if(!texto(datosConfiguracion.nombrePublico,150)||!datosConfiguracion.nombrePublico.trim()||
  !texto(datosConfiguracion.lema,240)||!texto(datosConfiguracion.bienvenidaTitulo,160)||!datosConfiguracion.bienvenidaTitulo.trim()||
  !texto(datosConfiguracion.bienvenidaTexto,500)||
  !color(datosConfiguracion.colorPrimario)||!color(datosConfiguracion.colorSecundario)||!color(datosConfiguracion.colorFondo)||
  !['A4','LETTER','LEGAL'].includes(datosConfiguracion.pdfPapel)||
  !['portrait','landscape'].includes(datosConfiguracion.pdfOrientacion)||
  !Number.isInteger(datosConfiguracion.pdfMargenMm)||datosConfiguracion.pdfMargenMm<8||datosConfiguracion.pdfMargenMm>35||
  typeof datosConfiguracion.pdfMostrarLogo!=='boolean'||typeof datosConfiguracion.pdfMostrarLema!=='boolean'||
  !(datosConfiguracion.logo===null||datosConfiguracion.logo===undefined||(typeof datosConfiguracion.logo==='string'&&datosConfiguracion.logo.length<=280100))){
  return {ok:false as const,message:'Revisá los campos institucionales, colores, logo y opciones de PDF.'};
 }
 if(!portadaValida(datosConfiguracion.pdfPortada))return {ok:false as const,message:'Imagen de portada inválida. Volvé a seleccionarla en Documentos y PDF.'};
 let tipo:string|null=null,datos:string|null=null;
 if(typeof datosConfiguracion.logo==='string'){
  const coincidenciaLogo=/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(datosConfiguracion.logo);
  if(!coincidenciaLogo||!formatoLogo(coincidenciaLogo[1],coincidenciaLogo[2])){return {ok:false as const,message:'Logo inválido. Utilizá PNG, JPEG o WEBP de hasta 200 KB.'};}
  tipo=coincidenciaLogo[1];datos=coincidenciaLogo[2];
 }

 return {ok:true as const,configuracion:datosConfiguracion as DatosConfiguracion,tipo,datos};
}
