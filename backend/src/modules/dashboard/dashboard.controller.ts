import type {RequestHandler} from 'express';
import type {crearServicioDashboard} from './dashboard.service.js';
import type {SeleccionDashboard} from './dashboard.domain.js';
import {validarConfiguracionDashboard} from './dashboard.domain.js';
export function crearControladoresDashboard(casos:ReturnType<typeof crearServicioDashboard>){
const {obtenerResumenDashboard,obtenerEstadisticasDashboard,obtenerFiltrosDashboard,obtenerPreferenciasDashboard,guardarPreferenciasDashboard}=casos;
const resumen:RequestHandler=async(req,res)=>{
    try {
      if (!req.auth?.organizacionId) {
        res.status(401).json({ message: 'La sesión no contiene una organización válida.' });
        return;
      }

      const resumen = await obtenerResumenDashboard(req.auth.organizacionId);
      res.json(resumen);
    } catch (error) {
      console.error('Error obteniendo el resumen del dashboard:', error);
      res.status(500).json({
        message: 'No fue posible obtener el resumen del dashboard.',
      });
    }
};
const estadisticas:RequestHandler=async(req,res)=>{
    try {
      if (!req.auth?.organizacionId || req.auth.roles.includes('DONANTE')) {
        res.status(403).json({ message: 'Las estadísticas institucionales requieren acceso administrativo.' });
        return;
      }
      const parametro = (nombre: string) => {
        const valor = req.query[nombre];
        return typeof valor === 'string' ? valor.trim() : '';
      };
      const comunidadId = parametro('comunidadId');
      const proyectoId = parametro('proyectoId');
      const area = parametro('area');
      const mesesTexto = parametro('meses');
      const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      if ((comunidadId && !uuid.test(comunidadId)) || (proyectoId && !uuid.test(proyectoId)) ||
          area.length > 120 || (mesesTexto && !['3', '6', '12'].includes(mesesTexto))) {
        res.status(400).json({ message: 'Revisá los filtros de comunidad, proyecto, área y período.' });
        return;
      }
      const filtros: SeleccionDashboard = {
        comunidadId: comunidadId || undefined,
        proyectoId: proyectoId || undefined,
        area: area || undefined,
        meses: mesesTexto ? Number(mesesTexto) as 3 | 6 | 12 : undefined,
      };
      res.json(await obtenerEstadisticasDashboard(req.auth.organizacionId, filtros));
    } catch (error) {
      console.error('Error obteniendo estadísticas de proyectos:', error);
      res.status(500).json({ message: 'No fue posible obtener las estadísticas del Dashboard.' });
    }
};
const filtros:RequestHandler=async(req,res)=>{
    try {
      if (!req.auth?.organizacionId || req.auth.roles.includes('DONANTE')) {
        res.status(403).json({ message: 'El catálogo del Dashboard requiere acceso administrativo.' });
        return;
      }
      res.json(await obtenerFiltrosDashboard(req.auth.organizacionId));
    } catch (error) {
      console.error('Error consultando filtros del Dashboard:', error);
      res.status(500).json({ message: 'No fue posible obtener los filtros del Dashboard.' });
    }
};
const leerPreferencias:RequestHandler=async(req,res)=>{
  try {
    if (!req.auth?.organizacionId || req.auth.roles.includes('DONANTE')) {
      res.status(403).json({ message: 'Acceso administrativo requerido.' }); return;
    }
    res.json({ configuracion: await obtenerPreferenciasDashboard(req.auth.sub,req.auth.organizacionId) });
  } catch (error) {
    console.error('Error obteniendo preferencias del Dashboard:', error);
    res.status(500).json({ message: 'No fue posible cargar las preferencias del Dashboard.' });
  }
};
const guardarPreferencias:RequestHandler=async(req,res)=>{
  try {
    if (!req.auth?.organizacionId || req.auth.roles.includes('DONANTE')) {
      res.status(403).json({ message: 'Acceso administrativo requerido.' }); return;
    }
    if (!validarConfiguracionDashboard(req.body?.configuracion)) {
      res.status(400).json({ message: 'La configuración del Dashboard no es válida.' }); return;
    }
    const autorizado=await guardarPreferenciasDashboard(req.auth.sub,req.auth.organizacionId,req.body.configuracion);
    if (!autorizado) { res.status(403).json({ message: 'Usuario no autorizado.' }); return; }
    res.sendStatus(204);
  } catch (error) {
    console.error('Error guardando preferencias del Dashboard:', error);
    res.status(500).json({ message: 'No fue posible guardar las preferencias del Dashboard.' });
  }
};

return {resumen,estadisticas,filtros,leerPreferencias,guardarPreferencias};
}
