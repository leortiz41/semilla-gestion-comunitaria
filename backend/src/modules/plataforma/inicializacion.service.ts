import {hashPassword,validateNewPassword} from '../../security/password.js';
import {CORREO_SUPERADMINISTRADOR_INICIAL,MAX_INTENTOS,VENTANA_INTENTOS_MS,BLOQUEO_MS,ErrorInicializacion,secretoDeInstalacionValido,aFecha,segundosHasta,type DependenciasInicializacion,type ConjuntoConexionesInicializacion,type ClienteInicializacion,type EstadoInicializacion} from './inicializacion.domain.js';
export {CORREO_SUPERADMINISTRADOR_INICIAL,ErrorInicializacion,secretoDeInstalacionValido} from './inicializacion.domain.js';
export type {DependenciasInicializacion,ConjuntoConexionesInicializacion,ClienteInicializacion} from './inicializacion.domain.js';
import type {PersistenciaInicializacion,ConfiguracionInicializacion} from './inicializacion.ports.js';

export function crearServicioInicializacion(repo:PersistenciaInicializacion,config:()=>ConfiguracionInicializacion){
function secretoConfigurado(secreto: string | undefined): string | null {
  return secreto && secreto.length >= 32 ? secreto : null;
}

function resolverDependencias(dependencias: DependenciasInicializacion) {
  const base=config();
  const conexiones = dependencias.conexiones ?? base.conexiones;
  const secretoInstalacion = secretoConfigurado(
    dependencias.secretoInstalacion ?? base.secretoInstalacion,
  );
  const identificadorOrganizacion = (
    dependencias.identificadorOrganizacion ?? base.identificadorOrganizacion ?? 'ministerio-sal-y-luz'
  ).trim().toLowerCase();

  if (!conexiones || !secretoInstalacion || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(identificadorOrganizacion)) {
    throw new ErrorInicializacion(503, 'El asistente de configuración inicial no está disponible.');
  }

  return {
    conexiones: conexiones as ConjuntoConexionesInicializacion,
    secretoInstalacion,
    identificadorOrganizacion,
  };
}

async function estadoBloqueado(cliente: ClienteInicializacion): Promise<EstadoInicializacion> {
  try {
    const resultado = await repo.bloquearEstado(cliente);

    const estado = resultado.rows[0];
    if (!estado) {
      throw new ErrorInicializacion(503, 'El asistente de configuración inicial no está disponible.');
    }

    return estado;
  } catch (error) {
    if (error instanceof ErrorInicializacion) throw error;
    throw new ErrorInicializacion(503, 'El asistente de configuración inicial no está disponible.');
  }
}

async function consumirSiExisteSuperadministrador(cliente: ClienteInicializacion): Promise<boolean> {
  const existente = await repo.buscarSuperadmin(cliente);

  if (!existente.rows[0]) return false;

  await repo.consumirExistente(cliente,existente.rows[0].id);
  return true;
}

async function registrarIntentoFallido(
  cliente: ClienteInicializacion,
  estado: EstadoInicializacion,
): Promise<number | undefined> {
  const ahora = new Date();
  const inicioVentana = aFecha(estado.ventana_intentos_inicia_en);
  const ventanaVencida = !inicioVentana || ahora.getTime() - inicioVentana.getTime() >= VENTANA_INTENTOS_MS;
  const intentos = (ventanaVencida ? 0 : estado.intentos_fallidos) + 1;
  const bloqueadoHasta = intentos >= MAX_INTENTOS ? new Date(ahora.getTime() + BLOQUEO_MS) : null;

  await repo.guardarIntento(cliente,intentos,ventanaVencida ? ahora : inicioVentana,bloqueadoHasta,ahora);

  return bloqueadoHasta ? segundosHasta(bloqueadoHasta) : undefined;
}

async function estadoInicializacionSuperadministrador(
  dependencias: DependenciasInicializacion = {},
): Promise<{ disponible: boolean }> {
  let configuracion: ReturnType<typeof resolverDependencias>;
  try {
    configuracion = resolverDependencias(dependencias);
  } catch {
    return { disponible: false };
  }

  try {
    const [estado, superadministrador] = await Promise.all([
      repo.consultarEstado(configuracion.conexiones),
      repo.consultarSuperadmin(configuracion.conexiones),
    ]);
    return { disponible: Boolean(estado.rows[0]) && !estado.rows[0].consumido_en && !superadministrador.rows.length };
  } catch {
    return { disponible: false };
  }
}

async function crearSuperadministradorInicial(
  entrada: { secretoInstalacion: string; contrasena: string; direccionIp: string | null; agenteUsuario: string | null },
  dependencias: DependenciasInicializacion = {},
): Promise<{ email: string }> {
  if (
    typeof entrada.secretoInstalacion !== 'string' ||
    typeof entrada.contrasena !== 'string' ||
    entrada.secretoInstalacion.length > 512 ||
    entrada.contrasena.length > 256
  ) {
    throw new ErrorInicializacion(400, 'Datos de configuración inválidos.');
  }

  try {
    validateNewPassword(entrada.contrasena);
  } catch (error) {
    throw new ErrorInicializacion(400, error instanceof Error ? error.message : 'La contraseña no es válida.');
  }

  const { conexiones, secretoInstalacion, identificadorOrganizacion } = resolverDependencias(dependencias);
  const cliente = await conexiones.connect();
  let transaccionAbierta = false;

  try {
    await cliente.query('BEGIN');
    transaccionAbierta = true;
    const estado = await estadoBloqueado(cliente);

    if (estado.consumido_en || await consumirSiExisteSuperadministrador(cliente)) {
      await cliente.query('COMMIT');
      transaccionAbierta = false;
      throw new ErrorInicializacion(410, 'La configuración inicial ya no está disponible.');
    }

    const bloqueadoHasta = aFecha(estado.bloqueado_hasta);
    if (bloqueadoHasta && bloqueadoHasta.getTime() > Date.now()) {
      await cliente.query('COMMIT');
      transaccionAbierta = false;
      throw new ErrorInicializacion(429, 'Demasiados intentos. Espera antes de volver a intentarlo.', segundosHasta(bloqueadoHasta));
    }

    if (!secretoDeInstalacionValido(entrada.secretoInstalacion, secretoInstalacion)) {
      const segundosReintento = await registrarIntentoFallido(cliente, estado);
      await cliente.query('COMMIT');
      transaccionAbierta = false;
      if (segundosReintento) {
        throw new ErrorInicializacion(429, 'Demasiados intentos. Espera antes de volver a intentarlo.', segundosReintento);
      }
      throw new ErrorInicializacion(401, 'No fue posible validar el secreto de instalación.');
    }

    const organizacion = await repo.bloquearOrganizacion(cliente,identificadorOrganizacion);
    const rol = await repo.consultarRol(cliente);
    const correoExistente = await repo.consultarCorreo(cliente,CORREO_SUPERADMINISTRADOR_INICIAL);

    if (!organizacion.rows[0] || !rol.rows[0]) {
      throw new ErrorInicializacion(503, 'La configuración inicial no está lista para crear la cuenta.');
    }
    if (correoExistente.rows.length) {
      throw new ErrorInicializacion(409, 'No fue posible completar la configuración inicial.');
    }

    const hashContrasena = await hashPassword(entrada.contrasena);
    const usuario = await repo.insertarUsuario(cliente,CORREO_SUPERADMINISTRADOR_INICIAL,hashContrasena,organizacion.rows[0].id);
    await repo.insertarRol(cliente,usuario.rows[0].id,rol.rows[0].id);
    await repo.auditarInicializacion(cliente,usuario.rows[0].id,JSON.stringify({rol:'SUPERADMINISTRADOR',organizacionIdentidad:identificadorOrganizacion}),entrada.direccionIp,entrada.agenteUsuario);
    await repo.consumirInicializacion(cliente,usuario.rows[0].id);
    await cliente.query('COMMIT');
    transaccionAbierta = false;
    return { email: CORREO_SUPERADMINISTRADOR_INICIAL };
  } catch (error) {
    if (transaccionAbierta) await cliente.query('ROLLBACK');
    throw error;
  } finally {
    cliente.release();
  }
}

return {estadoInicializacionSuperadministrador,crearSuperadministradorInicial};
}
