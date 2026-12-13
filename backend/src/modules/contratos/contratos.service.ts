import type {DependenciasContratos,TransaccionContratos} from './contratos.ports.js';
import type {Nodo,DatosContrato} from './contratos.domain.js';
export class ErrorContrato extends Error{constructor(public status:number,message:string){super(message);}}
export function crearServicioContratos(deps:DependenciasContratos|null){
function baseDisponible(){return !!deps;}
function dependencias(){if(!deps)throw new ErrorContrato(503,'Base no disponible.');return deps;}
function transaccion<T>(fn:(repo:TransaccionContratos)=>Promise<T>){return dependencias().transaccion(fn);}
async function opciones(org:string){const repo=dependencias().consultas;const [o,p,v,t]=await Promise.all([repo.organizacion(org),repo.proyectos(org),repo.proveedores(org),repo.personal(org)]);if(!o.rows.length)throw new ErrorContrato(404,'Organización no encontrada.');return {organizacion:o.rows[0],proyectos:p.rows,proveedores:v.rows,personal:t.rows};}
async function plantillas(org:string){return (await dependencias().consultas.plantillas(org)).rows;}
async function documentos(org:string){return (await dependencias().consultas.documentos(org)).rows;}
function crearPlantilla(org:string,usuario:string,nombre:string,contenido:Nodo){return transaccion(async repo=>{const {rows}=await repo.crearPlantilla(org,nombre,contenido,usuario);await repo.auditar(usuario,'CREAR_PLANTILLA_CONTRATO','plantillas_contrato',rows[0].id,{nombre:nombre.trim()});return rows[0];});}
function editarPlantilla(id:string,org:string,usuario:string,version:number,contenido:Nodo){return transaccion(async repo=>{const {rows}=await repo.editarPlantilla(id,org,version,contenido);if(!rows.length)throw new ErrorContrato(409,'Plantilla modificada por otro usuario o no disponible.');await repo.auditar(usuario,'EDITAR_PLANTILLA_CONTRATO','plantillas_contrato',rows[0].id,{version:rows[0].version});return rows[0];});}
function crearDocumento(org:string,usuario:string,d:DatosContrato){return transaccion(async repo=>{
 const p=await repo.proyecto(d.proyectoId,org);
 const v=d.proveedorId?await repo.proveedor(d.proveedorId,org):null;
 const t=d.personalId?await repo.trabajador(d.personalId,d.proyectoId,org):null;
 const pl=d.plantillaId?await repo.plantilla(d.plantillaId,org):null;
 if(!p.rowCount||(v&&!v.rowCount)||(t&&!t.rowCount)||(pl&&!pl.rowCount))throw new ErrorContrato(404,'Proyecto, contratista o plantilla fuera de la organización.');
 const {rows}=await repo.crearDocumento(org,d,usuario);
 await repo.versionInicial(rows[0].id,d.contenido,usuario);
 await repo.auditar(usuario,'CREAR_BORRADOR_CONTRATO','contratos_documento',rows[0].id,{proyectoId:d.proyectoId});return rows[0];
});}
function editarDocumento(id:string,org:string,usuario:string,version:number,titulo:string,contenido:Nodo){return transaccion(async repo=>{
 const {rows}=await repo.editarDocumento(id,org,version,titulo,contenido,usuario);
 if(!rows.length)throw new ErrorContrato(409,'Este borrador fue modificado o no está disponible para edición.');
 await repo.guardarVersion(rows[0].id,rows[0].version,contenido,usuario);
 await repo.auditar(usuario,'EDITAR_BORRADOR_CONTRATO','contratos_documento',rows[0].id,{version:rows[0].version});return rows[0];
});}

return {baseDisponible,opciones,plantillas,documentos,crearPlantilla,editarPlantilla,crearDocumento,editarDocumento};
}
