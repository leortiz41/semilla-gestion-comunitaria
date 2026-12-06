import type { ComunidadFila, DiagnosticoPoblacionViviendaFila } from './comunidades.repository.js';
import { validarMetasVision, type MetaVision } from './metas-vision.domain.js';
import type { VisionDesarrolloComunitariaFila } from './vision-desarrollo.repository.js';

export interface ComunidadListado {
  id: string;
  zonaId: string | null;
  nombre: string;
  barrioColonia: string | null;
  localidad: string | null;
  municipio: string;
  departamento: string;
  activo: boolean;
  nombreZona: string | null;
  zonaActiva: boolean | null;
}

export interface DiagnosticoPoblacionVivienda {
  poblacionAproximada: number | null;
  viviendasAproximadas: number | null;
  viviendasIntervencion: number | null;
  tiposVivienda: string | null;
}

export type AreaVisionDesarrollo =
  | 'EVANGELISMO'
  | 'EDUCACION_FORMAL'
  | 'EDUCACION_COMUNITARIA'
  | 'INFRAESTRUCTURA';

export interface VisionDesarrolloComunitaria {
  area: AreaVisionDesarrollo;
  situacionActual: string | null;
  prioridad: 'ALTA' | 'MEDIA' | 'BAJA' | null;
  metaDesarrollo: string | null;
  metas: MetaVision[];
  revision: number;
}


function mapearComunidad(comunidad: ComunidadFila): ComunidadListado {
  return {
    id: comunidad.id,
    zonaId: comunidad.zona_id,
    nombre: comunidad.nombre,
    barrioColonia: comunidad.barrio_colonia,
    localidad: comunidad.localidad,
    municipio: comunidad.municipio,
    departamento: comunidad.departamento,
    activo: comunidad.activo,
    nombreZona: comunidad.nombre_zona,
    zonaActiva: comunidad.zona_activa,
  };
}

function mapearDiagnosticoPoblacionVivienda(
  diagnostico: DiagnosticoPoblacionViviendaFila,
): DiagnosticoPoblacionVivienda {
  return {
    poblacionAproximada: diagnostico.poblacion_aproximada,
    viviendasAproximadas: diagnostico.viviendas_aproximadas,
    viviendasIntervencion: diagnostico.viviendas_intervencion,
    tiposVivienda: diagnostico.tipos_vivienda,
  };
}

function mapearVisionDesarrollo(
  vision: VisionDesarrolloComunitariaFila,
): VisionDesarrolloComunitaria {
  return {
    area: vision.area,
    situacionActual: vision.situacion_actual,
    prioridad: vision.prioridad,
    metaDesarrollo: vision.meta_desarrollo,
    metas: vision.metas,
    revision: vision.revision,
  };
}

type DatosComunidad = { zonaId:string; nombre:string; municipio:string; departamento:string };
export interface RepositorioComunidades {
 consultarComunidadesPorOrganizacion(org:string):Promise<ComunidadFila[]>;
 insertarComunidadBasica(org:string,datos:DatosComunidad):Promise<ComunidadFila|null>;
 actualizarComunidadBasica(org:string,id:string,datos:DatosComunidad):Promise<ComunidadFila|null>;
 actualizarEstadoComunidad(org:string,id:string,activo:boolean):Promise<ComunidadFila|null>;
 consultarDiagnosticoPoblacion(org:string,id:string):Promise<DiagnosticoPoblacionViviendaFila|undefined>;
 actualizarDiagnosticoPoblacion(org:string,id:string,datos:DiagnosticoPoblacionVivienda):Promise<DiagnosticoPoblacionViviendaFila|null>;
 consultarVisionesDesarrollo(org:string,id:string):Promise<VisionDesarrolloComunitariaFila[]|undefined>;
 persistirVisionDesarrollo(org:string,id:string,datos:VisionDesarrolloComunitaria,usuario:string,metas:MetaVision[],revision:number):Promise<VisionDesarrolloComunitariaFila|null>;
}

export function crearServicioComunidades(repo:RepositorioComunidades) {
async function listarComunidadesPorOrganizacion(
  organizacionId: string,
): Promise<ComunidadListado[]> {
  const comunidades = await repo.consultarComunidadesPorOrganizacion(organizacionId);
  return comunidades.map(mapearComunidad);
}

async function crearComunidadBasica(
  organizacionId: string,
  datos: {
    zonaId: string;
    nombre: string;
    municipio: string;
    departamento: string;
  },
): Promise<ComunidadListado | null> {

  const resultado = await repo.insertarComunidadBasica(organizacionId, datos);

  if (!resultado) {
    return null;
  }

  return mapearComunidad(resultado);
}

async function editarComunidadBasica(
  organizacionId: string,
  comunidadId: string,
  datos: {
    zonaId: string;
    nombre: string;
    municipio: string;
    departamento: string;
  },
): Promise<ComunidadListado | null> {

  const resultado = await repo.actualizarComunidadBasica(organizacionId, comunidadId, datos);

  if (!resultado) {
    return null;
  }

  return mapearComunidad(resultado);
}

async function cambiarEstadoComunidad(
  organizacionId: string,
  comunidadId: string,
  activo: boolean,
): Promise<ComunidadListado | null> {

  const resultado = await repo.actualizarEstadoComunidad(organizacionId, comunidadId, activo);

  if (!resultado) {
    return null;
  }

  return mapearComunidad(resultado);
}

async function obtenerDiagnosticoPoblacionVivienda(
  organizacionId: string,
  comunidadId: string,
): Promise<DiagnosticoPoblacionVivienda | null | undefined> {

  const resultado = await repo.consultarDiagnosticoPoblacion(organizacionId, comunidadId);

  if (!resultado) {
    return undefined;
  }

  const fila = resultado;
  if (
    fila.poblacion_aproximada === null &&
    fila.viviendas_aproximadas === null &&
    fila.viviendas_intervencion === null &&
    fila.tipos_vivienda === null
  ) {
    return null;
  }

  return mapearDiagnosticoPoblacionVivienda(fila);
}

async function guardarDiagnosticoPoblacionVivienda(
  organizacionId: string,
  comunidadId: string,
  datos: DiagnosticoPoblacionVivienda,
): Promise<DiagnosticoPoblacionVivienda | null> {

  const resultado = await repo.actualizarDiagnosticoPoblacion(organizacionId, comunidadId, datos);

  if (!resultado) {
    return null;
  }

  return mapearDiagnosticoPoblacionVivienda(resultado);
}

async function obtenerVisionesDesarrolloComunitaria(
  organizacionId: string, comunidadId: string,
): Promise<VisionDesarrolloComunitaria[] | undefined> {
  const filas = await repo.consultarVisionesDesarrollo(organizacionId, comunidadId);
  return filas?.map(mapearVisionDesarrollo);
}

async function guardarVisionDesarrolloComunitaria(
  organizacionId: string, comunidadId: string, datos: VisionDesarrolloComunitaria,
  usuarioId: string,
): Promise<VisionDesarrolloComunitaria | null> {
  const { metas, revision } = validarMetasVision(datos.metas, datos.revision);
  const fila = await repo.persistirVisionDesarrollo(organizacionId, comunidadId, datos, usuarioId, metas, revision);
  return fila ? mapearVisionDesarrollo(fila) : null;
}

return {listarComunidadesPorOrganizacion,crearComunidadBasica,editarComunidadBasica,cambiarEstadoComunidad,obtenerDiagnosticoPoblacionVivienda,guardarDiagnosticoPoblacionVivienda,obtenerVisionesDesarrolloComunitaria,guardarVisionDesarrolloComunitaria};
}
export type ServicioComunidades = ReturnType<typeof crearServicioComunidades>;
