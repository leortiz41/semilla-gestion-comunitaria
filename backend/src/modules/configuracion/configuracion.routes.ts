import {Router} from 'express';
import {authenticateAccessToken,requireRole,requirePermission} from '../../middleware/auth.middleware.js';
import {consultar,actualizar} from './configuracion.composition.js';
import {controladoresPlantillas} from './plantillas.composition.js';
export const configuracionInstitucionalRouter=Router();
configuracionInstitucionalRouter.use(authenticateAccessToken);
const administrar=[requireRole('ADMINISTRADOR'),requirePermission('usuarios.gestionar')];
configuracionInstitucionalRouter.get('/',consultar);
configuracionInstitucionalRouter.put('/',...administrar,actualizar);

configuracionInstitucionalRouter.get('/plantillas',...administrar,controladoresPlantillas.listar);
configuracionInstitucionalRouter.get('/plantillas/:tipo/historial',...administrar,controladoresPlantillas.historial);
configuracionInstitucionalRouter.put('/plantillas/:tipo',...administrar,controladoresPlantillas.publicar);

// Solo formato publicado de evidencias; no expone historial, autores ni otras plantillas.
configuracionInstitucionalRouter.get('/plantillas/informe_evidencias/publicada',requireRole('ADMINISTRADOR','COORDINADOR','CAMPO'),(req,res,next)=>{if(!req.auth?.permisos.some(p=>p==='evidencias.ver'||p==='evidencias.gestionar')){res.status(403).json({message:'No tiene permisos para consultar este formato.'});return;}next();},controladoresPlantillas.evidenciaPublicada);

// La ficha usa únicamente el formato publicado de la organización autenticada.
configuracionInstitucionalRouter.get('/plantillas/expediente_familia/publicada',requireRole('ADMINISTRADOR','COORDINADOR','CAMPO'),requirePermission('comunidades.ver'),controladoresPlantillas.fichaFamiliarPublicada);
