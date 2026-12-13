import {Router} from 'express';
import {authenticateAccessToken,requirePermission,requireRole} from '../../middleware/auth.middleware.js';
import {controladoresProveedores} from './proveedores.composition.js';
const {listarTipos,crearTipo,listar,crear,editar}=controladoresProveedores;
export const proveedoresRouter=Router();
proveedoresRouter.use(authenticateAccessToken,requireRole('ADMINISTRADOR','COORDINADOR','CAMPO'),requirePermission('pagos.ver'));
const modificar=[requireRole('ADMINISTRADOR','COORDINADOR'),requirePermission('pagos.gestionar')];

proveedoresRouter.get('/tipos',listarTipos);
proveedoresRouter.post('/tipos',...modificar,crearTipo);
proveedoresRouter.get('/',listar);
proveedoresRouter.post('/',...modificar,crear);
proveedoresRouter.put('/:id',...modificar,editar);
