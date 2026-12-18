import type {CasosUsoFamilias} from './familias.ports.js';
import type { RequestHandler } from 'express';
import { esUuid } from '../../domain/expediente.js';
import { camposFamilia } from './familias.domain.js';

export function crearControladoresFamilias(casos:CasosUsoFamilias|null){
  const listarComunidadesPermitidas: RequestHandler = async (req, res) => {
    try {
      if (!casos) { res.status(503).json({ message: 'Base de datos no disponible.' }); return; }
      const rows = await casos.listarComunidadesFamilia(req.auth!.organizacionId);
      res.setHeader('Cache-Control', 'no-store');
      res.json({ comunidades: rows });
    } catch (error) {
      console.error('Error consultando comunidades de familias:', error);
      res.status(500).json({ message: 'No fue posible consultar comunidades.' });
    }
  };

  const listarExpedientesFamiliares: RequestHandler = async (req, res) => {
    try {
      if (!casos) { res.status(503).json({ message: 'Base de datos no disponible.' }); return; }
      const rows = await casos.listarFamilias(req.auth!.organizacionId);
      res.setHeader('Cache-Control', 'no-store');
      res.json({ familias: rows });
    } catch (error) {
      console.error('Error consultando familias:', error);
      res.status(500).json({ message: 'No fue posible consultar las familias.' });
    }
  };

  const consultarExpedienteFamiliar: RequestHandler = async (req, res) => {
    if (!esUuid(req.params.familiaId)) { res.status(400).json({ message: 'Familia no válida.' }); return; }
    try {
      if (!casos) { res.status(503).json({ message: 'Base de datos no disponible.' }); return; }
      const familia = await casos.obtenerFamilia(req.params.familiaId, req.auth!.organizacionId);
      const rows = familia ? [familia] : [];
      if (!rows.length) { res.status(404).json({ message: 'Familia no encontrada.' }); return; }
      res.setHeader('Cache-Control', 'no-store');
      res.json({ familia: rows[0] });
    } catch (error) {
      console.error('Error consultando perfil familiar:', error);
      res.status(500).json({ message: 'No fue posible recuperar el perfil.' });
    }
  };

  const registrarFamilia: RequestHandler = async (req, res) => {
    const datos = camposFamilia(req.body);
    if (!datos.comunidadId || !esUuid(datos.comunidadId) ||
        !datos.nombreReferencia || datos.nombreReferencia.length > 180 ||
        datos.numeroCasa === null || datos.direccionReferencia === null) {
      res.status(400).json({ message: 'Revisá la comunidad, el nombre y la dirección de referencia.' }); return;
    }
    try {
      if (!casos) { res.status(503).json({ message: 'Base de datos no disponible.' }); return; }
      const familiaCreada = await casos.crearFamilia(datos, req.auth!.organizacionId);
      const rows = familiaCreada ? [familiaCreada] : [];
      if (!rows.length) { res.status(404).json({ message: 'Comunidad no autorizada o inactiva.' }); return; }
      res.status(201).json({ id: rows[0].id });
    } catch (error) {
      console.error('Error registrando familia:', error);
      res.status(500).json({ message: 'No fue posible registrar la familia.' });
    }
  };

  const modificarFamilia: RequestHandler = async (req, res) => {
    const datos = camposFamilia(req.body);
    const activo = req.body?.activo;
    if (!esUuid(req.params.familiaId) || !datos.comunidadId || !esUuid(datos.comunidadId) ||
        (!datos.nombreReferencia && req.body?.nombreReferencia !== '') || datos.numeroCasa === null || datos.direccionReferencia === null ||
        typeof activo !== 'boolean') {
      res.status(400).json({ message: 'Datos del expediente no válidos.' }); return;
    }
    try {
      if (!casos) { res.status(503).json({ message: 'Base de datos no disponible.' }); return; }
      const rowCount = await casos.actualizarFamilia(req.params.familiaId, datos, activo, req.auth!.organizacionId);
      if (!rowCount) { res.status(404).json({ message: 'Familia o comunidad no disponible, o el estado cambió. Recarga el expediente.' }); return; }
      res.sendStatus(204);
    } catch (error) {
      console.error('Error actualizando familia:', error);
      res.status(500).json({ message: 'No fue posible actualizar la familia.' });
    }
  };
  return {listarComunidadesPermitidas,listarExpedientesFamiliares,consultarExpedienteFamiliar,registrarFamilia,modificarFamilia};
}

export function crearControladorEstadoFamilia(cambiar:import('./familias.service.js').CambiarEstadoFamilia|null):RequestHandler {
 return async(req,res)=>{
  const id=req.params.familiaId,activo=req.body?.activo;
  if(!esUuid(id)||typeof activo!=='boolean'){res.status(400).json({message:'Familia o estado no válido.'});return;}
  if(!req.auth?.organizacionId||!req.auth.sub){res.status(401).json({message:'Sesión sin organización.'});return;}
  if(!cambiar){res.status(503).json({message:'Base de datos no disponible.'});return;}
  try{
   if(!await cambiar(id,activo,req.auth.sub,req.auth.organizacionId)){res.status(404).json({message:'Familia no encontrada.'});return;}
   res.sendStatus(204);
  }catch(error){console.error('Error cambiando estado familiar:',error);res.status(500).json({message:'No fue posible cambiar el estado.'});}
 };
}
