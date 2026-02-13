import { Router } from 'express';
import {
  getAllClients,
  getClientById,
  getClientRiskProfile,
  getClientRewardsProfile,
  createClient,
  updateClient,
  deleteClient,
} from '../controllers/client.controller';
import { authenticate, requireRole } from '../middleware/auth.middleware';
import { UserRole } from '../types';

const router = Router();

router.use(authenticate);

router.get('/', requireRole('Cliente'), getAllClients);
router.get('/:id/risk', requireRole('AnalistaRiesgo'), getClientRiskProfile);
router.get('/:id/rewards', requireRole('AsesorComercial'), getClientRewardsProfile);
router.get('/:id', requireRole('Cliente'), getClientById);
router.post('/', requireRole('AsesorComercial'), createClient);
router.put('/:id', requireRole('AsesorComercial'), updateClient);
router.delete('/:id', requireRole('Administrador'), deleteClient);

export default router;
